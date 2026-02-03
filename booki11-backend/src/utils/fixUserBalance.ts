/**
 * Utility script to fix locked balance for a specific user
 * 
 * Usage:
 *   npx ts-node src/utils/fixUserBalance.ts <email>
 *   npx ts-node src/utils/fixUserBalance.ts ronydas3030@gmail.com
 */

import prisma from '../config/database';
import { AtomicEscrowService } from '../services/payments/atomicEscrowService';

async function fixUserBalance(email: string) {
  console.log(`\n🔍 Looking up user: ${email}\n`);

  // Find user by email
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, firstName: true, lastName: true }
  });

  if (!user) {
    console.error(`❌ User not found: ${email}`);
    process.exit(1);
  }

  console.log(`✅ Found user: ${user.firstName} ${user.lastName} (${user.email})`);
  console.log(`   User ID: ${user.id}\n`);

  // Get current wallet state
  const wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
  if (!wallet) {
    console.error(`❌ Wallet not found for user ${user.id}`);
    process.exit(1);
  }

  console.log(`💰 Current Wallet State:`);
  console.log(`   Available Balance: ${wallet.balance.toNumber()} coins`);
  console.log(`   Locked Balance: ${wallet.lockedBalance.toNumber()} coins`);
  console.log(`   Total: ${wallet.balance.toNumber() + wallet.lockedBalance.toNumber()} coins\n`);

  // Calculate expected locked balance
  console.log(`📊 Calculating expected locked balance...\n`);
  
  const expected = await AtomicEscrowService.calculateExpectedLockedBalance(user.id);
  
  console.log(`📋 Expected Breakdown:`);
  console.log(`   From Bet Offers: ${expected.breakdown.betOffers} coins`);
  console.log(`   From Bet Accept Legs: ${expected.breakdown.betAcceptLegs} coins`);
  console.log(`   From P2P Orders: ${expected.breakdown.p2pOrders} coins`);
  console.log(`   From P2P Trades: ${expected.breakdown.p2pTrades} coins`);
  console.log(`   -----------------------------------`);
  console.log(`   Expected Total: ${expected.expectedLockedBalance} coins\n`);

  const discrepancy = wallet.lockedBalance.toNumber() - expected.expectedLockedBalance;
  
  if (Math.abs(discrepancy) <= 0.01) {
    console.log(`✅ No discrepancy found! Locked balance is correct.\n`);
    return;
  }

  console.log(`⚠️  Discrepancy Found:`);
  console.log(`   Actual Locked: ${wallet.lockedBalance.toNumber()} coins`);
  console.log(`   Expected Locked: ${expected.expectedLockedBalance} coins`);
  console.log(`   Difference: ${discrepancy > 0 ? '+' : ''}${discrepancy.toFixed(2)} coins\n`);

  // Show details
  console.log(`\n📝 Active Items Contributing to Locked Balance:\n`);

  if (expected.details.betOffers.length > 0) {
    console.log(`   Bet Offers (${expected.details.betOffers.length}):`);
    for (const offer of expected.details.betOffers) {
      console.log(`     - Offer ${offer.id.substring(0, 8)}...: ${offer.amount} coins`);
    }
  }

  if (expected.details.betAcceptLegs.length > 0) {
    console.log(`   Bet Accept Legs (${expected.details.betAcceptLegs.length}):`);
    for (const leg of expected.details.betAcceptLegs) {
      console.log(`     - Leg ${leg.id.substring(0, 8)}...: ${leg.amount} coins`);
    }
  }

  if (expected.details.p2pOrders.length > 0) {
    console.log(`   P2P Orders (${expected.details.p2pOrders.length}):`);
    for (const order of expected.details.p2pOrders) {
      console.log(`     - Order ${order.id.substring(0, 8)}...: ${order.amount} coins`);
    }
  }

  if (expected.details.p2pTrades.length > 0) {
    console.log(`   P2P Trades (${expected.details.p2pTrades.length}):`);
    for (const trade of expected.details.p2pTrades) {
      console.log(`     - Trade ${trade.id.substring(0, 8)}...: ${trade.amount} coins`);
    }
  }

  // Prompt for confirmation
  console.log(`\n🔧 Fixing locked balance...\n`);
  
  const result = await AtomicEscrowService.reconcileLockedBalance(user.id, false);

  if (result.wasFixed) {
    console.log(`✅ Successfully fixed locked balance!`);
    console.log(`   Previous: ${result.actualLockedBalance} coins`);
    console.log(`   New: ${result.expectedLockedBalance} coins`);
  } else {
    console.log(`ℹ️  No fix was needed.`);
  }

  // Verify final state
  const finalWallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
  console.log(`\n💰 Final Wallet State:`);
  console.log(`   Available Balance: ${finalWallet!.balance.toNumber()} coins`);
  console.log(`   Locked Balance: ${finalWallet!.lockedBalance.toNumber()} coins`);
  console.log(`   Total: ${finalWallet!.balance.toNumber() + finalWallet!.lockedBalance.toNumber()} coins\n`);
}

// Main
const email = process.argv[2];

if (!email) {
  console.log(`
Usage: npx ts-node src/utils/fixUserBalance.ts <email>

Example:
  npx ts-node src/utils/fixUserBalance.ts user@example.com
`);
  process.exit(1);
}

fixUserBalance(email)
  .then(() => {
    console.log('✅ Done!\n');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Error:', err.message);
    process.exit(1);
  });

