import prisma from '../../config/database';

export class PaymentMethodService {
  static async createPaymentMethod(
    userId: string,
    methodData: { methodName: string; accountNumber: string; paymentDetails: string; }
  ) {
    const { methodName, accountNumber, paymentDetails } = methodData;
    const paymentMethod = await prisma.userPaymentMethod.create({
      data: { userId, methodName, accountNumber, paymentDetails, isActive: true }
    });
    return paymentMethod;
  }

  static async getUserPaymentMethods(userId: string) {
    const paymentMethods = await prisma.userPaymentMethod.findMany({
      where: { userId, isActive: true },
      orderBy: { createdAt: 'desc' }
    });
    return paymentMethods;
  }

  static async updatePaymentMethod(
    paymentMethodId: string,
    userId: string,
    updateData: { methodName?: string; accountNumber?: string; paymentDetails?: string; }
  ) {
    const paymentMethod = await prisma.userPaymentMethod.findUnique({ where: { id: paymentMethodId } });
    if (!paymentMethod || paymentMethod.userId !== userId) throw new Error('Payment method not found or unauthorized');
    const updatedPaymentMethod = await prisma.userPaymentMethod.update({ where: { id: paymentMethodId }, data: updateData });
    return updatedPaymentMethod;
  }

  static async deletePaymentMethod(paymentMethodId: string, userId: string) {
    const paymentMethod = await prisma.userPaymentMethod.findUnique({ where: { id: paymentMethodId } });
    if (!paymentMethod || paymentMethod.userId !== userId) throw new Error('Payment method not found or unauthorized');
    await prisma.userPaymentMethod.update({ where: { id: paymentMethodId }, data: { isActive: false } });
  }
}


