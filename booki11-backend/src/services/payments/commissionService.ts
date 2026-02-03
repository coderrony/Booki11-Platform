import prisma from '../../config/database';

export class CommissionService {
  static async getCurrentCommissionRate(): Promise<number> {
    const envRate = process.env.COMMISSION_RATE;
    if (envRate !== undefined && envRate !== null) {
      const v = Number(envRate);
      if (!Number.isNaN(v) && v >= 0 && v <= 1) return v;
    }
    const settings = await prisma.commissionSettings.findFirst({ where: { isActive: true }, orderBy: { effectiveFrom: 'desc' } });
    return settings?.commissionPerCoin.toNumber() || 0.05;
  }

  static async updateCommissionRate(adminUserId: string, newRate: number): Promise<void> {
    await prisma.commissionSettings.updateMany({ where: { isActive: true }, data: { isActive: false } });
    await prisma.commissionSettings.create({ data: { commissionPerCoin: newRate, isActive: true, createdBy: adminUserId, effectiveFrom: new Date() } });
  }

  static async setUserSpecialCommission(userId: string, specialRate: number | null): Promise<void> {
    await prisma.user.update({ where: { id: userId }, data: { specialCommissionRate: specialRate } });
  }

  static async getUserCommissionRate(userId: string): Promise<number> {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { specialCommissionRate: true } });
    if (user?.specialCommissionRate) return user.specialCommissionRate.toNumber();
    return this.getCurrentCommissionRate();
  }

  static async getCommissionHistory(limit: number = 50, offset: number = 0) {
    return prisma.commissionSettings.findMany({ orderBy: { effectiveFrom: 'desc' }, take: limit, skip: offset });
  }
}


