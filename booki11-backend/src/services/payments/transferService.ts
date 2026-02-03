import prisma from '../../config/database';
import { OTPService } from '../../utils/otp';

import { TransactionType } from '../../types';
import { getIO } from '../../realtime/io';

export class TransferService {
  static async initiateTransfer(
    senderId: string,
    recipientEmail: string,
    amount: number
  ): Promise<{ transferId: string; message: string; chargeAmount: number; totalDeduction: number }> {
    // Validate minimum transfer amount
    const minAmount = parseFloat(process.env.MIN_TRANSFER_AMOUNT || '3');
    if (amount < minAmount) {
      throw new Error(`Minimum transfer amount is ${minAmount} coins.`);
    }

    // Input validation
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Invalid transfer amount.');
    }

    // Email validation (basic)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      throw new Error('Invalid recipient email address.');
    }

    // Get transfer charge rate from environment (default 0.20)
    // Formula: Charge = (Amount ÷ 10) × TRANSFER_CHARGE_RATE
    // Example: 10 coins → (10 ÷ 10) × 0.20 = 0.20 coins
    const chargeRate = parseFloat(process.env.TRANSFER_CHARGE_RATE || '0.20');
    
    // Calculate charge with proper decimal handling (2 decimal places)
    const chargeAmount = Math.round((amount / 10) * chargeRate * 100) / 100;
    const totalDeduction = Math.round((amount + chargeAmount) * 100) / 100;

    const senderWallet = await prisma.wallet.findUnique({ 
      where: { userId: senderId }, 
      include: { user: true } 
    });

    if (!senderWallet) {
      throw new Error('Wallet not found');
    }

    // Check if sender has enough balance for transfer + charge
    if (senderWallet.balance.toNumber() < totalDeduction) {
      throw new Error(
        `Insufficient balance. You need ${totalDeduction} coins (${amount} transfer + ${chargeAmount} charge) but have ${senderWallet.balance.toNumber()} coins.`
      );
    }

    const recipient = await prisma.user.findUnique({ 
      where: { email: recipientEmail.toLowerCase() } 
    });

    if (!recipient) {
      throw new Error('Recipient not found. Please check the email address.');
    }

    if (recipient.id === senderId) {
      throw new Error('You cannot transfer coins to yourself.');
    }

    // Send OTP email with charge information
    const otp = await OTPService.sendTransferOTP(
      senderWallet.user.email,
      senderWallet.user.firstName,
      amount,
      recipientEmail,
      chargeAmount
    );

    // Create transfer record with charge amount
    const transfer = await prisma.coinTransfer.create({
      data: {
        senderId,
        recipientId: recipient.id,
        recipientEmail: recipientEmail.toLowerCase(),
        coinAmount: amount,
        chargeAmount,
        otpToken: otp,
        otpExpiresAt: OTPService.getOTPExpiryTime(),
        status: 'PENDING_OTP'
      }
    });

    return { 
      transferId: transfer.id, 
      message: 'OTP sent to your email. Please verify to complete the transfer.',
      chargeAmount,
      totalDeduction
    };
  }

  static async verifyAndCompleteTransfer(
    transferId: string,
    senderId: string,
    providedOTP: string
  ): Promise<void> {
    // Variables to store data for socket/messages (outside transaction scope)
    let senderUserId = '';
    let recipientUserId = '';
    let transferAmount = 0;
    let chargeAmount = 0;
    let recipientEmail = '';
    let senderName = '';
    let senderEmail = '';

    // CRITICAL: Use transaction from the start to prevent race conditions
    await prisma.$transaction(async (tx) => {
      // Re-fetch transfer inside transaction with row lock
      const transfer = await tx.coinTransfer.findUnique({ 
        where: { id: transferId }, 
        include: { sender: true, recipient: true } 
      });

      if (!transfer || transfer.senderId !== senderId) {
        throw new Error('Transfer not found or unauthorized');
      }

      // CRITICAL: Check status inside transaction to prevent double processing
      if (transfer.status !== 'PENDING_OTP') {
        throw new Error('Transfer already processed or cancelled');
      }

      if (!transfer.otpToken || !transfer.otpExpiresAt) {
        throw new Error('Invalid transfer state');
      }

    if (OTPService.isOTPExpired(transfer.otpExpiresAt)) {
        await tx.coinTransfer.update({ 
          where: { id: transferId }, 
          data: { status: 'FAILED' } 
        });
        throw new Error('OTP has expired. Please initiate a new transfer.');
      }

      if (!OTPService.validateOTP(providedOTP, transfer.otpToken)) {
        throw new Error('Invalid OTP. Please check and try again.');
      }

      // Store data for use outside transaction
      senderUserId = transfer.senderId;
      recipientUserId = transfer.recipientId;
      transferAmount = transfer.coinAmount.toNumber();
      chargeAmount = transfer.chargeAmount.toNumber();
      recipientEmail = transfer.recipientEmail;
      senderName = `${transfer.sender.firstName} ${transfer.sender.lastName}`;
      senderEmail = transfer.sender.email;

      const totalDeduction = transferAmount + chargeAmount;

      // CRITICAL: Re-validate balance inside transaction (prevent race condition)
      const senderWallet = await tx.wallet.findUnique({
        where: { userId: transfer.senderId }
      });

      if (!senderWallet) {
        throw new Error('Sender wallet not found');
      }

      if (senderWallet.balance.toNumber() < totalDeduction) {
        await tx.coinTransfer.update({ 
          where: { id: transferId }, 
          data: { status: 'FAILED' } 
        });
        throw new Error('Insufficient balance. Please check your account.');
      }

      // CRITICAL: Update status to PROCESSING before actual transfer (prevent double-spend)
      await tx.coinTransfer.update({ 
        where: { id: transferId }, 
        data: { status: 'COMPLETED' } // Lock the transfer immediately
      });

      // Execute the actual transfer
      const recipientWallet = await tx.wallet.findUnique({
        where: { userId: transfer.recipientId }
      });

      if (!recipientWallet) {
        throw new Error('Recipient wallet not found');
      }

      // Deduct only the transfer amount here; the charge is deducted later
      const senderNewBalance = senderWallet.balance.toNumber() - transferAmount;
      const recipientNewBalance = recipientWallet.balance.toNumber() + transferAmount;

      // Update both wallets
      await tx.wallet.update({
        where: { userId: transfer.senderId },
        data: { balance: senderNewBalance }
      });

      await tx.wallet.update({
        where: { userId: transfer.recipientId },
        data: { balance: recipientNewBalance }
      });

      // Create transaction records (audit trail)
      await tx.transaction.create({
        data: {
          userId: transfer.senderId,
          walletId: senderWallet.id,
          type: TransactionType.TRANSFER,
          amount: -transferAmount,
          balanceBefore: senderWallet.balance.toNumber(),
          balanceAfter: senderWallet.balance.toNumber() - transferAmount,
          referenceId: transfer.id,
          referenceType: 'coin_transfer',
          description: `Transfer to ${transfer.recipientEmail}`,
          status: 'COMPLETED'
        }
      });

      await tx.transaction.create({
        data: {
          userId: transfer.recipientId,
          walletId: recipientWallet.id,
          type: TransactionType.TRANSFER,
          amount: transferAmount,
          balanceBefore: recipientWallet.balance.toNumber(),
          balanceAfter: recipientNewBalance,
          referenceId: transfer.id,
          referenceType: 'coin_transfer',
          description: `Transfer from ${transfer.sender.email}`,
          status: 'COMPLETED'
        }
      });

      // Deduct charge from sender
      if (chargeAmount > 0) {
        // Get fresh sender wallet balance after transfer deduction
        const updatedSenderWallet = await tx.wallet.findUnique({
          where: { userId: transfer.senderId }
        });

        if (!updatedSenderWallet) {
          throw new Error('Sender wallet not found');
        }

        const balanceAfterCharge = updatedSenderWallet.balance.toNumber() - chargeAmount;

        // Check if enough balance for charge (should always be true, but safety check)
        if (balanceAfterCharge < 0) {
          throw new Error('Insufficient balance for charge deduction');
        }

        await tx.wallet.update({
          where: { userId: transfer.senderId },
          data: { balance: balanceAfterCharge }
        });

        // Record the charge transaction
        await tx.transaction.create({
          data: {
            userId: transfer.senderId,
            walletId: updatedSenderWallet.id,
            type: TransactionType.COMMISSION,
            amount: -chargeAmount,
            balanceBefore: updatedSenderWallet.balance.toNumber(),
            balanceAfter: balanceAfterCharge,
            referenceId: transfer.id,
            referenceType: 'transfer_charge',
            description: `Transfer charge (${(chargeAmount / transferAmount * 100).toFixed(1)}%) for ${transferAmount} coins`,
            status: 'COMPLETED'
          }
        });

        // Record in TransferCharge table for admin tracking
        await tx.transferCharge.create({
          data: {
            userId: transfer.senderId,
            referenceId: transfer.id,
            referenceType: 'COIN_TRANSFER',
            chargeAmount,
            chargeRate: chargeAmount / transferAmount, // Actual rate used
            transactionAmount: transferAmount
          }
        });
      }

      // Update transfer completion timestamp
      await tx.coinTransfer.update({ 
        where: { id: transferId }, 
        data: { 
          completedAt: new Date() 
        } 
      });

      // CRITICAL: Clear OTP token after successful use (prevent reuse)
      await tx.coinTransfer.update({
        where: { id: transferId },
        data: {
          otpToken: null,
          otpExpiresAt: null
        }
      });
    }, {
      timeout: 10000, // 10 second timeout for safety
      isolationLevel: 'Serializable' // Highest isolation level to prevent race conditions
    });

    // Send real-time balance updates via socket
    try {
      const io = getIO();
      
      // Get updated wallets for both users
      const [senderWallet, recipientWallet] = await Promise.all([
        prisma.wallet.findUnique({ where: { userId: senderUserId } }),
        prisma.wallet.findUnique({ where: { userId: recipientUserId } })
      ]);

      // Emit balance update to sender
      if (senderWallet) {
        io.to(`user_${senderUserId}`).emit('balance_updated', {
          balance: senderWallet.balance.toNumber(),
          lockedBalance: senderWallet.lockedBalance.toNumber()
        });
      }

      // Emit balance update to recipient
      if (recipientWallet) {
        io.to(`user_${recipientUserId}`).emit('balance_updated', {
          balance: recipientWallet.balance.toNumber(),
          lockedBalance: recipientWallet.lockedBalance.toNumber()
        });
      }
    } catch (socketError) {
    }

    // Send notification messages to both users
    try {
      // Message for sender (red theme)
      await prisma.userMessage.create({
        data: {
          userId: senderUserId,
          title: 'TRANSFER_SENT',
          content: JSON.stringify({
            amount: transferAmount,
            charge: chargeAmount,
            total: transferAmount + chargeAmount,
            recipient: recipientEmail,
            timestamp: new Date().toISOString()
          }),
          type: 'ALERT', // Used to identify transfer messages
          sentBy: 'system'
        }
      });

      // Message for recipient (green theme)
      await prisma.userMessage.create({
        data: {
          userId: recipientUserId,
          title: 'TRANSFER_RECEIVED',
          content: JSON.stringify({
            amount: transferAmount,
            senderName: senderName,
            senderEmail: senderEmail,
            timestamp: new Date().toISOString()
          }),
          type: 'INFO', // Used to identify transfer messages
          sentBy: 'system'
        }
      });
    } catch (messageError) {
    }
  }

  static async getTransferHistory(userId: string, limit: number = 20, offset: number = 0) {
    const transfers = await prisma.coinTransfer.findMany({
      where: { OR: [ { senderId: userId }, { recipientId: userId } ] },
      include: {
        sender: { select: { firstName: true, lastName: true, email: true } },
        recipient: { select: { firstName: true, lastName: true, email: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset
    });
    return transfers.map(transfer => ({
      id: transfer.id,
      type: transfer.senderId === userId ? 'sent' : 'received',
      amount: transfer.coinAmount.toNumber(),
      chargeAmount: transfer.chargeAmount.toNumber(),
      counterparty: transfer.senderId === userId 
        ? `${transfer.recipient.firstName} ${transfer.recipient.lastName}`
        : `${transfer.sender.firstName} ${transfer.sender.lastName}`,
      email: transfer.senderId === userId ? transfer.recipientEmail : transfer.sender.email,
      status: transfer.status,
      createdAt: transfer.createdAt,
      completedAt: transfer.completedAt
    }));
  }
}


