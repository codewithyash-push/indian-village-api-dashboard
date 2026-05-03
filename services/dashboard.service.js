const { prisma } = require('./prisma');

async function getClientDashboard(apiClient) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [states, districts, subDistricts, villages, callsToday, avgResponse, recentLogs] =
    await prisma.$transaction([
      prisma.state.count(),
      prisma.district.count(),
      prisma.subDistrict.count(),
      prisma.village.count(),
      prisma.apiLog.count({
        where: { apiClientId: apiClient.id, createdAt: { gte: since } }
      }),
      prisma.apiLog.aggregate({
        where: { apiClientId: apiClient.id, createdAt: { gte: since } },
        _avg: { responseTimeMs: true }
      }),
      prisma.apiLog.findMany({
        where: { apiClientId: apiClient.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          endpoint: true,
          method: true,
          statusCode: true,
          responseTimeMs: true,
          createdAt: true
        }
      })
    ]);

  return {
    client: {
      id: apiClient.id,
      name: apiClient.name,
      email: apiClient.email,
      planType: apiClient.planType,
      rateLimitPerDay: apiClient.rateLimitPerDay
    },
    usage: {
      callsToday,
      remainingToday: Math.max(apiClient.rateLimitPerDay - callsToday, 0),
      avgResponseTimeMs: Number((avgResponse._avg.responseTimeMs || 0).toFixed(2))
    },
    coverage: {
      countries: 1,
      states,
      districts,
      subDistricts,
      villages
    },
    recentLogs: recentLogs.map((log) => ({
      ...log,
      id: log.id.toString()
    }))
  };
}

async function getAdminDashboard() {
  const [clients, activeClients, calls, errors] = await prisma.$transaction([
    prisma.apiClient.count(),
    prisma.apiClient.count({ where: { isActive: true } }),
    prisma.apiLog.count(),
    prisma.apiLog.count({ where: { statusCode: { gte: 400 } } })
  ]);

  return { clients, activeClients, calls, errors };
}

module.exports = { getAdminDashboard, getClientDashboard };
