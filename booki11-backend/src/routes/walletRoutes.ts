import { Router } from 'express';
import { WalletService } from '../services/payments/walletService';
import { TransferService } from '../services/payments/transferService';
import { PaymentMethodService } from '../services/payments/paymentMethodService';
import { authenticateToken } from '../middleware/auth';
import { validateTransferRequest, validateOTPRequest } from '../middleware/inputValidation';
import { Request, Response } from 'express';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    emailVerified: boolean;
    isActive: boolean;
  };
}

const router = Router();

const getBalance = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const balance = await WalletService.getWalletBalance(userId);
    res.json({
      success: true,
      data: balance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch balance'
    });
  }
};

const getTransactions = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { limit = 50, offset = 0 } = req.query;
    const transactions = await WalletService.getTransactionHistory(
      userId,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({
      success: true,
      data: transactions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transactions'
    });
  }
};

const initiateTransfer = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    // Check if user account is active and email is verified
    const user = req.user;
    if (!user?.emailVerified) {
      res.status(403).json({ 
        success: false, 
        message: 'Please verify your email address before making transfers. Logout and login to verify.',
        code: 'EMAIL_NOT_VERIFIED',
      });
      return;
    }

    if (!user?.isActive) {
      res.status(403).json({ 
        success: false, 
        message: 'Your account is currently inactive. Please contact support.',
        code: 'ACCOUNT_INACTIVE',
      });
      return;
    }

    const { recipientEmail, amount } = req.body;

    if (!recipientEmail || !amount || amount <= 0) {
      res.status(400).json({ success: false, message: 'Invalid transfer data' });
      return;
    }

    const result = await TransferService.initiateTransfer(userId, recipientEmail, amount);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Transfer initiation failed'
    });
  }
};

const verifyTransfer = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { transferId, otp } = req.body;

    if (!transferId || !otp) {
      res.status(400).json({ success: false, message: 'Transfer ID and OTP required' });
      return;
    }

    await TransferService.verifyAndCompleteTransfer(transferId, userId, otp);
    res.json({ success: true, message: 'Transfer completed successfully' });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Transfer verification failed'
    });
  }
};

const getTransferHistory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { limit = 20, offset = 0 } = req.query;
    const transfers = await TransferService.getTransferHistory(
      userId,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({ success: true, data: transfers });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transfer history'
    });
  }
};

const createPaymentMethod = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { methodName, accountNumber, paymentDetails } = req.body;

    if (!methodName || !accountNumber || !paymentDetails) {
      res.status(400).json({ success: false, message: 'All fields are required' });
      return;
    }

    const paymentMethod = await PaymentMethodService.createPaymentMethod(userId, {
      methodName,
      accountNumber,
      paymentDetails
    });

    res.json({ success: true, data: paymentMethod });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to create payment method'
    });
  }
};

const getPaymentMethods = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const paymentMethods = await PaymentMethodService.getUserPaymentMethods(userId);
    res.json({ success: true, data: paymentMethods });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment methods'
    });
  }
};

const updatePaymentMethod = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { paymentMethodId } = req.params;
    const { methodName, accountNumber, paymentDetails } = req.body;

    if (!paymentMethodId) {
      res.status(400).json({ success: false, message: 'Payment method ID is required' });
      return;
    }

    const updatedPaymentMethod = await PaymentMethodService.updatePaymentMethod(
      paymentMethodId,
      userId,
      { methodName, accountNumber, paymentDetails }
    );

    res.json({ success: true, data: updatedPaymentMethod });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to update payment method'
    });
  }
};

const deletePaymentMethod = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { paymentMethodId } = req.params;
    
    if (!paymentMethodId) {
      res.status(400).json({ success: false, message: 'Payment method ID is required' });
      return;
    }

    await PaymentMethodService.deletePaymentMethod(paymentMethodId, userId);
    res.json({ success: true, message: 'Payment method deleted successfully' });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to delete payment method'
    });
  }
};

router.get('/balance', authenticateToken, getBalance);
router.get('/transactions', authenticateToken, getTransactions);

// CRITICAL: Rate limiting for security
const { rateLimit } = require('../middleware/rateLimit');

router.post('/transfer-coins', 
  rateLimit({ keyPrefix: 'transfer:initiate', limit: 5, windowSec: 3600 }), // Max 5 transfers per hour
  authenticateToken, 
  validateTransferRequest, 
  initiateTransfer
);

router.post('/verify-transfer', 
  rateLimit({ keyPrefix: 'transfer:verify', limit: 10, windowSec: 600 }), // Max 10 OTP attempts per 10 min
  authenticateToken, 
  validateOTPRequest, 
  verifyTransfer
);

router.get('/transfer-history', authenticateToken, getTransferHistory);

router.post('/payment-methods', authenticateToken, createPaymentMethod);
router.get('/payment-methods', authenticateToken, getPaymentMethods);
router.put('/payment-methods/:paymentMethodId', authenticateToken, updatePaymentMethod);
router.delete('/payment-methods/:paymentMethodId', authenticateToken, deletePaymentMethod);

export default router;
