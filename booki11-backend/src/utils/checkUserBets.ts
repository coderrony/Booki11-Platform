/**
 * Check user's bet offers and legs in detail
 */

import prisma from '../config/database';

async function checkUserBets() {
  const email = 'ronydas3030@gmail.com';
  
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, firstName: true, lastName: true }
  });
  
  if (!user) {
    console.log('User not found');
    return;
  }
  
  console.log('User:', user.firstName, user.lastName);
  console.log('User ID:', user.id);
  
  // Get wallet
  const wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
  console.log('\n💰 Current Wallet:');
  console.log('   Balance:', wallet?.balance.toNumber());
  console.log('   Locked:', wallet?.lockedBalance.toNumber());
  
  // Get all bet offers created by user
  const betOffers = await prisma.betOffer.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
  });
  
  console.log('\n=== BET OFFERS (Created by user) ===');
  console.log('Total:', betOffers.length);
  
  let totalOpenAmount = 0;
  let unsettledCount = 0;
  
  const openStatuses = ['open', 'partially_filled'];
  
  for (const offer of betOffers) {
    const amountOpen = offer.amountOpen.toNumber();
    const amountTotal = offer.amountTotal.toNumber();
    const isOpen = openStatuses.includes(offer.status) && amountOpen > 0;
    
    console.log(
      `  ${isOpen ? '🟢' : '⚪'} Offer ${offer.publicId}`,
      `| Status: ${offer.status.padEnd(15)}`,
      `| Open: ${amountOpen.toString().padStart(6)}`,
      `| Total: ${amountTotal}`
    );
    
    if (isOpen) {
      totalOpenAmount += amountOpen;
      unsettledCount++;
    }
  }
  
  console.log('\n  Summary:');
  console.log('  Unsettled offer count:', unsettledCount);
  console.log('  Total open amount:', totalOpenAmount);
  
  // Get all bet accept legs where user participates
  const betLegs = await prisma.betAcceptLeg.findMany({
    where: {
      OR: [
        { makerUserId: user.id },
        { takerUserId: user.id },
      ]
    },
    include: {
      offer: { select: { publicId: true, optionKey: true } }
    },
    orderBy: { createdAt: 'desc' },
  });
  
  console.log('\n=== BET ACCEPT LEGS (User is maker or taker) ===');
  console.log('Total:', betLegs.length);
  
  let totalLegAmount = 0;
  let activeLegCount = 0;
  
  const activeStatuses = ['live', 'matched'];
  
  for (const leg of betLegs) {
    const isMaker = leg.makerUserId === user.id;
    const role = isMaker ? 'MAKER' : 'TAKER';
    
    // Parse terms to get actual stake
    let userStake = 0;
    try {
      const terms = JSON.parse(leg.termsSnapshot || '{}');
      userStake = isMaker 
        ? Number(terms.makerStake || leg.amount) 
        : Number(terms.takerStake || leg.amount);
    } catch {
      userStake = leg.amount.toNumber();
    }
    
    const isActive = activeStatuses.includes(leg.status);
    
    console.log(
      `  ${isActive ? '🟢' : '⚪'} Leg ${leg.id.substring(0,8)}`,
      `| ${role.padEnd(5)}`,
      `| Status: ${leg.status.padEnd(10)}`,
      `| Stake: ${userStake.toString().padStart(6)}`,
      `| Offer: ${leg.offer?.publicId || 'N/A'}`
    );
    
    if (isActive) {
      totalLegAmount += userStake;
      activeLegCount++;
    }
  }
  
  console.log('\n  Summary:');
  console.log('  Active leg count:', activeLegCount);
  console.log('  Total user stake in active legs:', totalLegAmount);
  
  console.log('\n=== EXPECTED LOCKED BALANCE ===');
  console.log('  From open offers (maker):', totalOpenAmount);
  console.log('  From active legs:', totalLegAmount);
  console.log('  Expected Total:', totalOpenAmount + totalLegAmount);
  console.log('  Actual Locked:', wallet?.lockedBalance.toNumber());
  console.log('  Discrepancy:', (wallet?.lockedBalance.toNumber() || 0) - (totalOpenAmount + totalLegAmount));
}

checkUserBets()
  .then(() => process.exit(0))
  .catch(e => { console.error(e); process.exit(1); });

