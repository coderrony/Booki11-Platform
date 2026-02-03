import { Request, Response, NextFunction } from 'express';


export const validateRegistration = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const { email, password, firstName, lastName, phone } = req.body;

  if (!email || !password || !firstName || !lastName || !phone) {
    res.status(400).json({
      success: false,
      message: 'Email, password, first name, last name, and phone are required',
    });
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    res.status(400).json({
      success: false,
      message: 'Please provide a valid email address',
    });
    return;
  }

  if (password.length < 8) {
    res.status(400).json({
      success: false,
      message: 'Password must be at least 8 characters long',
    });
    return;
  }

  if (firstName.trim().length < 2) {
    res.status(400).json({
      success: false,
      message: 'First name must be at least 2 characters long',
    });
    return;
  }

  if (lastName.trim().length < 2) {
    res.status(400).json({
      success: false,
      message: 'Last name must be at least 2 characters long',
    });
    return;
  }

  if (phone.trim().length < 10) {
    res.status(400).json({
      success: false,
      message: 'Please provide a valid phone number',
    });
    return;
  }

  next();
};

export const validateLogin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({
      success: false,
      message: 'Email and password are required',
    });
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    res.status(400).json({
      success: false,
      message: 'Please provide a valid email address',
    });
    return;
  }

  next();
};

export const validateCreateBet = (req: Request, res: Response, next: NextFunction): void => {
  const { fixtureId, oddsPercentage, stake } = req.body;

  if (!fixtureId || typeof fixtureId !== 'number') {
    res.status(400).json({
      success: false,
      message: 'Valid fixture ID is required'
    });
    return;
  }

  if (typeof oddsPercentage !== 'number') {
    res.status(400).json({
      success: false,
      message: 'Odds percentage must be a number'
    });
    return;
  }

  if (typeof stake !== 'number' || stake <= 0) {
    res.status(400).json({
      success: false,
      message: 'Stake must be a positive number'
    });
    return;
  }

  next();
};

export const validateCreateMatchWinnerBet = (req: Request, res: Response, next: NextFunction): void => {
  const { selectedTeam } = req.body;

  if (!selectedTeam || typeof selectedTeam !== 'string') {
    res.status(400).json({
      success: false,
      message: 'Selected team is required'
    });
    return;
  }

  next();
};

export const validateCreateOverUnderBet = (req: Request, res: Response, next: NextFunction): void => {
  const { targetValue, isOver, description } = req.body;

  if (typeof targetValue !== 'number' || targetValue < 0) {
    res.status(400).json({
      success: false,
      message: 'Target value must be a positive number'
    });
    return;
  }

  if (typeof isOver !== 'boolean') {
    res.status(400).json({
      success: false,
      message: 'isOver must be a boolean'
    });
    return;
  }

  if (!description || typeof description !== 'string') {
    res.status(400).json({
      success: false,
      message: 'Description is required'
    });
    return;
  }

  next();
};

export const validateAcceptBet = (req: Request, res: Response, next: NextFunction): void => {
  const { acceptanceType, acceptedStake } = req.body;

  if (!acceptanceType || !['full', 'partial'].includes(acceptanceType)) {
    res.status(400).json({
      success: false,
      message: 'Acceptance type must be either "full" or "partial"'
    });
    return;
  }

  if (acceptanceType === 'partial') {
    if (typeof acceptedStake !== 'number' || acceptedStake <= 0) {
      res.status(400).json({
        success: false,
        message: 'Accepted stake must be a positive number for partial acceptance'
      });
      return;
    }
  }

  next();
};
