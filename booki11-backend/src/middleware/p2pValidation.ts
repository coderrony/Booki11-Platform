import { Request, Response, NextFunction } from 'express';
import validator from 'validator';

/**
 * P2P Input Validation Middleware
 * Protects against SQL Injection, XSS, and malicious inputs
 */

/**
 * Validate P2P Order Creation
 */
export const validateP2POrder = (req: Request, res: Response, next: NextFunction) => {
  try {
    const { orderType, coinAmount, pricePerCoin, description } = req.body;

    // Validate order type
    if (!orderType || !['BUY', 'SELL'].includes(orderType)) {
      res.status(400).json({ 
        success: false, 
        message: 'Invalid order type. Must be BUY or SELL.' 
      });
      return;
    }

    // Validate coin amount
    const amount = Number(coinAmount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
      res.status(400).json({ 
        success: false, 
        message: 'Invalid coin amount. Must be between 0 and 1,000,000.' 
      });
      return;
    }

    // Validate price per coin
    const price = Number(pricePerCoin);
    if (!Number.isFinite(price) || price <= 0 || price > 1000000) {
      res.status(400).json({ 
        success: false, 
        message: 'Invalid price. Must be between 0 and 1,000,000.' 
      });
      return;
    }

    // Sanitize description (prevent XSS)
    if (description) {
      const sanitized = validator.escape(String(description).substring(0, 500));
      req.body.description = sanitized;
    }

    // Validate payment methods
    if (!req.body.paymentMethods || typeof req.body.paymentMethods !== 'object') {
      res.status(400).json({ 
        success: false, 
        message: 'Payment methods required' 
      });
      return;
    }

    next();
  } catch (error) {
    res.status(400).json({ 
      success: false, 
      message: 'Invalid request data' 
    });
  }
};

/**
 * Validate Trade Creation
 */
export const validateTradeCreation = (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tradeAmount, paymentMethod } = req.body;
    const { orderId } = req.params;

    // Validate orderId (prevent injection)
    if (!orderId || typeof orderId !== 'string' || orderId.length < 10 || orderId.length > 50) {
      res.status(400).json({ 
        success: false, 
        message: 'Invalid order ID' 
      });
      return;
    }

    // Validate trade amount
    const amount = Number(tradeAmount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
      res.status(400).json({ 
        success: false, 
        message: 'Invalid trade amount' 
      });
      return;
    }

    // Validate payment method ID
    if (!paymentMethod || typeof paymentMethod !== 'string' || paymentMethod.length < 10) {
      res.status(400).json({ 
        success: false, 
        message: 'Invalid payment method' 
      });
      return;
    }

    next();
  } catch (error) {
    res.status(400).json({ 
      success: false, 
      message: 'Invalid trade data' 
    });
  }
};

/**
 * Validate Payment Confirmation/Acceptance
 */
export const validatePaymentAction = (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tradeId } = req.params;

    // Validate tradeId (prevent injection)
    if (!tradeId || typeof tradeId !== 'string' || tradeId.length < 10 || tradeId.length > 50) {
      res.status(400).json({ 
        success: false, 
        message: 'Invalid trade ID' 
      });
      return;
    }

    next();
  } catch (error) {
    res.status(400).json({ 
      success: false, 
      message: 'Invalid request' 
    });
  }
};

