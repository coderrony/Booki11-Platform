import { Request, Response } from 'express';
import prisma from '../config/database';
import { BettingService } from '../services/bettingService';
import { EscrowService } from '../services/payments/escrowService';
import cricketDataService from '../services/cricketDataService';
import { io } from '../server';
import { getOptions } from '../services/bettingOptions/bettingOptionsManager';
import { 
  CreateMatchWinnerBetRequest, 
  CreateOverUnderBetRequest, 
  AcceptBetRequest,
  BetType,
  BetStatus,
  BetAcceptanceStatus
} from '../types';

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

export const createMatchWinnerBet = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = req.user?.id;
  const { fixtureId, selectedTeam, oddsPercentage, stake }: CreateMatchWinnerBetRequest = req.body;
  
  try {
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const options = await getOptions(fixtureId);
    const requestedOption = options.find(o => o.type === 'MATCH_WINNER' && o.active);
    if (!requestedOption) {
      res.status(400).json({
        success: false,
        message: 'এই betting option আর উপলব্ধ নেই।',
        code: 'OPTION_EXPIRED'
      });
      return;
    }

    const validation = BettingService.validateBetCreation(BetType.MATCH_WINNER, stake, oddsPercentage);
    if (!validation.isValid) {
      res.status(400).json({ success: false, message: validation.error });
      return;
    }

    let fixture = await prisma.fixture.findUnique({
      where: { id: fixtureId },
      include: {
        localteam: true,
        visitorteam: true,
        league: true,
        season: true,
      },
    });

    if (!fixture) {
      try {
        const apiFixture = await cricketDataService.getFixtureById(fixtureId);
        if (apiFixture) {
          fixture = {
            id: Number(apiFixture.id),
            localteam: apiFixture.localTeam,
            visitorteam: apiFixture.visitorTeam,
            league: apiFixture.league,
            live: apiFixture.live,
            status: apiFixture.status,
            startingAt: apiFixture.startingAt,
          } as any;
        }
      } catch (apiError) {
      }
    }

    if (!fixture) {
      res.status(404).json({ success: false, message: 'Fixture not found' });
      return;
    }
    if (fixture.status !== 'NS' && fixture.status !== 'LIVE') {
      res.status(400).json({ success: false, message: 'Cannot bet on completed matches' });
      return;
    }

    const validTeams = [fixture.localteam?.name, fixture.visitorteam?.name].filter(Boolean);
    if (!validTeams.includes(selectedTeam)) {
      res.status(400).json({ success: false, message: 'Invalid team selection' });
      return;
    }

    const userBalance = await EscrowService.getUserBalance(userId);
    if (userBalance.balance < stake) {
      res.status(400).json({ success: false, message: 'Insufficient balance' });
      return;
    }

    const userExists = await prisma.user.findUnique({ where: { id: userId } });
    if (!userExists) {
      res.status(400).json({ success: false, message: 'User not found' });
      return;
    }


    const requiredAcceptorStake = BettingService.calculateAcceptorStake(stake, oddsPercentage);
    const totalPot = stake + requiredAcceptorStake;

    await EscrowService.lockCoinsInEscrow(userId, stake);

    
    
    const fixtureExists = await prisma.fixture.findUnique({ 
      where: { id: fixtureId },
      include: { localteam: true, visitorteam: true, league: true, season: true }
    });
    if (!fixtureExists) {
      res.status(400).json({ success: false, message: 'Fixture not found in database' });
      return;
    }
    
    
    const bet = await prisma.bet.create({
      data: {
        creatorId: userId,
        fixtureId,
        betType: BetType.MATCH_WINNER,
        selection: selectedTeam,
        oddsPercentage,
        creatorStake: stake,
        requiredAcceptorStake,
        totalPot,
        remainingStake: stake,
        status: BetStatus.OPEN
      },
      include: {
        creator: {
          select: { id: true, firstName: true, lastName: true }
        }
      }
    });

    res.json({
      success: true,
      message: 'Match winner bet created successfully',
      data: bet
    });

    try {
      io.emit('bet_created', {
        fixtureId,
        betType: BetType.MATCH_WINNER,
        bet
      });
    } catch (error) {
    }
  } catch (error: any) {
    
    if (error.code === 'P2003') {
      res.status(400).json({
        success: false,
        message: 'Foreign key constraint violation - invalid user or fixture reference',
        details: process.env.NODE_ENV === 'development' ? {
          code: error.code,
          constraint: error.meta?.constraint,
          modelName: error.meta?.modelName
        } : undefined
      });
      return;
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to create bet'
    });
  }
};

export const createOverUnderBet = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = req.user?.id;
  const { fixtureId, targetValue, isOver, oddsPercentage, stake, description }: CreateOverUnderBetRequest = req.body;
  
  try {
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const options = await getOptions(fixtureId);
    const requestedOption = options.find(o => o.type === 'FIRST_OVER_TOTAL' && o.active);
    if (!requestedOption) {
      res.status(400).json({
        success: false,
        message: 'এই betting option আর উপলব্ধ নেই।',
        code: 'OPTION_EXPIRED'
      });
      return;
    }

    const validation = BettingService.validateBetCreation(BetType.OVER_UNDER, stake, oddsPercentage, targetValue);
    if (!validation.isValid) {
      res.status(400).json({ success: false, message: validation.error });
      return;
    }

    let fixture = await prisma.fixture.findUnique({
      where: { id: fixtureId },
      include: {
        localteam: true,
        visitorteam: true,
        league: true,
        season: true,
      },
    });

    if (!fixture) {
      try {
        const apiFixture = await cricketDataService.getFixtureById(fixtureId);
        if (apiFixture) {
          fixture = {
            id: Number(apiFixture.id),
            localteam: apiFixture.localTeam,
            visitorteam: apiFixture.visitorTeam,
            league: apiFixture.league,
            live: apiFixture.live,
            status: apiFixture.status,
            startingAt: apiFixture.startingAt,
          } as any;
        }
      } catch (apiError) {
      }
    }

    if (!fixture) {
      res.status(404).json({ success: false, message: 'Fixture not found' });
      return;
    }
    if (fixture.status !== 'NS' && fixture.status !== 'LIVE') {
      res.status(400).json({ success: false, message: 'Cannot bet on completed matches' });
      return;
    }

    const userBalance = await EscrowService.getUserBalance(userId);
    if (userBalance.balance < stake) {
      res.status(400).json({ success: false, message: 'Insufficient balance' });
      return;
    }

    const adjustedTarget = BettingService.adjustOverUnderTarget(targetValue);
    const requiredAcceptorStake = BettingService.calculateAcceptorStake(stake, oddsPercentage);
    const totalPot = stake + requiredAcceptorStake;

    const userExists = await prisma.user.findUnique({ where: { id: userId } });
    if (!userExists) {
      res.status(400).json({ success: false, message: 'User not found' });
      return;
    }

    await EscrowService.lockCoinsInEscrow(userId, stake);

    
    const fixtureExistsOverUnder = await prisma.fixture.findUnique({ 
      where: { id: fixtureId },
      include: { localteam: true, visitorteam: true, league: true, season: true }
    });
    if (!fixtureExistsOverUnder) {
      res.status(400).json({ success: false, message: 'Fixture not found in database' });
      return;
    }
    
    const bet = await prisma.bet.create({
      data: {
        creatorId: userId,
        fixtureId,
        betType: BetType.OVER_UNDER,
        selection: isOver ? 'over' : 'under',
        targetValue: adjustedTarget,
        oddsPercentage,
        creatorStake: stake,
        requiredAcceptorStake,
        totalPot,
        remainingStake: stake,
        description,
        status: BetStatus.OPEN
      },
      include: {
        creator: {
          select: { id: true, firstName: true, lastName: true }
        }
      }
    });

    res.json({
      success: true,
      message: 'Over/Under bet created successfully',
      data: bet
    });

    try {
      io.emit('bet_created', {
        fixtureId,
        betType: BetType.OVER_UNDER,
        bet
      });
    } catch (error) {
    }
  } catch (error: any) {
    
    if (error.code === 'P2003') {
      res.status(400).json({
        success: false,
        message: 'Foreign key constraint violation - invalid user or fixture reference',
        details: process.env.NODE_ENV === 'development' ? {
          code: error.code,
          constraint: error.meta?.constraint,
          modelName: error.meta?.modelName
        } : undefined
      });
      return;
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to create bet'
    });
  }
};

export const acceptBet = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const betId = req.params.betId;
    if (!betId) {
      res.status(400).json({ success: false, message: 'Bet ID is required' });
      return;
    }

    const { acceptanceType, acceptedStake }: AcceptBetRequest = req.body;

    const bet = await prisma.bet.findUnique({
      where: { id: betId },
      include: {
        creator: true,
        fixture: true
      }
    });

    if (!bet) {
      res.status(404).json({ success: false, message: 'Bet not found' });
      return;
    }

    if (bet.fixture) {
      const options = await getOptions(bet.fixture.id);
      const requestedOption = options.find(o => o.type === bet.betType && o.active);
      if (!requestedOption) {
        res.status(400).json({
          success: false,
          message: 'এই betting option আর উপলব্ধ নেই।',
          code: 'OPTION_EXPIRED'
        });
        return;
      }
    }

    if (bet.creatorId === userId) {
      res.status(400).json({ success: false, message: 'Cannot accept your own bet' });
      return;
    }

    if (bet.status !== BetStatus.OPEN) {
      res.status(400).json({ success: false, message: 'Bet is no longer available' });
      return;
    }

    if (bet.fixture.status !== 'NS' && bet.fixture.status !== 'LIVE') {
      res.status(400).json({ success: false, message: 'Cannot accept bet on completed matches' });
      return;
    }

    let finalAcceptedStake: number;
    let requiredAcceptorStake: number;

    if (acceptanceType === 'full') {
      finalAcceptedStake = bet.remainingStake.toNumber();
    } else {
      if (!acceptedStake || acceptedStake <= 0) {
        res.status(400).json({ success: false, message: 'Invalid accepted stake amount' });
        return;
      }
      
      if (acceptedStake > bet.remainingStake.toNumber()) {
        res.status(400).json({ success: false, message: 'Accepted stake exceeds remaining stake' });
        return;
      }
      
      finalAcceptedStake = acceptedStake;
    }

    requiredAcceptorStake = BettingService.calculateAcceptorStake(finalAcceptedStake, bet.oddsPercentage.toNumber());

    const userBalance = await EscrowService.getUserBalance(userId);
    if (userBalance.balance < requiredAcceptorStake) {
      res.status(400).json({ success: false, message: 'Insufficient balance' });
      return;
    }

    await EscrowService.lockCoinsInEscrow(userId, requiredAcceptorStake);

    const acceptorOdds = BettingService.getOppositeOdds(bet.oddsPercentage.toNumber());

    const betAcceptance = await prisma.betAcceptance.create({
      data: {
        betId: betId,
        acceptorId: userId,
        acceptedStake: finalAcceptedStake,
        acceptorStake: requiredAcceptorStake,
        acceptorOddsPercentage: acceptorOdds,
        status: BetAcceptanceStatus.ACTIVE
      },
      include: {
        acceptor: {
          select: { id: true, firstName: true, lastName: true }
        }
      }
    });

    const newRemainingStake = bet.remainingStake.toNumber() - finalAcceptedStake;
    const newStatus = newRemainingStake <= 0 ? BetStatus.MATCHED : BetStatus.OPEN;

    await prisma.bet.update({
      where: { id: betId },
      data: {
        remainingStake: newRemainingStake,
        status: newStatus
      }
    });

    res.json({
      success: true,
      message: 'Bet accepted successfully',
      data: betAcceptance
    });

    try {
      io.emit('bet_accepted', {
        betId,
        acceptorId: userId,
        betAcceptance
      });
      
      const creatorWallet = await EscrowService.getUserBalance(bet.creatorId);
      const acceptorWallet = await EscrowService.getUserBalance(userId);
      
      io.to(`user_${bet.creatorId}`).emit('balance_updated', {
        balance: creatorWallet.balance,
        lockedBalance: creatorWallet.lockedBalance
      });
      
      io.to(`user_${userId}`).emit('balance_updated', {
        balance: acceptorWallet.balance,
        lockedBalance: acceptorWallet.lockedBalance
      });
    } catch (error) {
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to accept bet'
    });
  }
};

export const getBets = async (req: Request, res: Response): Promise<void> => {
  try {
    const { fixtureId, betType, status, limit = 20, offset = 0 } = req.query;

    const where: any = {};
    
    if (fixtureId) {
      where.fixtureId = parseInt(fixtureId as string);
    }
    
    if (betType) {
      where.betType = betType as BetType;
    }
    
    if (status) {
      where.status = status as BetStatus;
    } else {
      where.status = BetStatus.OPEN;
    }

    const bets = await prisma.bet.findMany({
      where,
      include: {
        creator: {
          select: { id: true, firstName: true, lastName: true }
        },
        fixture: {
          include: { localteam: true, visitorteam: true }
        },
        acceptances: {
          include: {
            acceptor: {
              select: { id: true, firstName: true, lastName: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit as string),
      skip: parseInt(offset as string)
    });

    const total = await prisma.bet.count({ where });

    res.json({
      success: true,
      data: bets,
      pagination: {
        total,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bets'
    });
  }
};

export const getMyBets = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { limit = 20, offset = 0 } = req.query;

    const createdBets = await prisma.bet.findMany({
      where: { creatorId: userId },
      include: {
        creator: {
          select: { id: true, firstName: true, lastName: true }
        },
        fixture: {
          include: { localteam: true, visitorteam: true }
        },
        acceptances: {
          include: {
            acceptor: {
              select: { id: true, firstName: true, lastName: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const acceptedBets = await prisma.betAcceptance.findMany({
      where: { acceptorId: userId },
      include: {
        bet: {
          include: {
            creator: {
              select: { id: true, firstName: true, lastName: true }
            },
            fixture: {
              include: { localteam: true, visitorteam: true }
            }
          }
        },
        acceptor: {
          select: { id: true, firstName: true, lastName: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: {
        createdBets,
        acceptedBets
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user bets'
    });
  }
};

export const getBetDetails = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = req.params.id;

    if (!id) {
      res.status(400).json({
        success: false,
        message: 'Bet ID is required'
      });
      return;
    }

    const bet = await prisma.bet.findUnique({
      where: { id },
      include: {
        creator: {
          select: { id: true, firstName: true, lastName: true }
        },
        fixture: {
          include: { localteam: true, visitorteam: true }
        },
        acceptances: {
          include: {
            acceptor: {
              select: { id: true, firstName: true, lastName: true }
            }
          }
        }
      }
    });

    if (!bet) {
      res.status(404).json({ success: false, message: 'Bet not found' });
      return;
    }

    res.json({
      success: true,
      data: bet
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bet details'
    });
  }
};
