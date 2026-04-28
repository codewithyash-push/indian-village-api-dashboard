const { prisma } = require('./prisma');

function normalizePaging(page, limit) {
  const parsedPage = Math.max(Number(page) || 1, 1);
  const parsedLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);

  return {
    page: parsedPage,
    limit: parsedLimit,
    skip: (parsedPage - 1) * parsedLimit
  };
}

async function listStates() {
  return prisma.state.findMany({
    orderBy: { name: 'asc' }
  });
}

async function listDistrictsByState(stateId) {
  return prisma.district.findMany({
    where: { stateId: Number(stateId) },
    orderBy: { name: 'asc' }
  });
}

async function listSubDistrictsByDistrict(districtId) {
  return prisma.subDistrict.findMany({
    where: { districtId: Number(districtId) },
    orderBy: { name: 'asc' }
  });
}

async function listVillagesBySubDistrict(subDistrictId, page, limit) {
  const paging = normalizePaging(page, limit);

  const [villages, total] = await prisma.$transaction([
    prisma.village.findMany({
      where: { subDistrictId: Number(subDistrictId) },
      orderBy: { name: 'asc' },
      skip: paging.skip,
      take: paging.limit
    }),
    prisma.village.count({
      where: { subDistrictId: Number(subDistrictId) }
    })
  ]);

  return {
    villages,
    pagination: {
      page: paging.page,
      limit: paging.limit,
      total,
      totalPages: Math.ceil(total / paging.limit) || 1
    }
  };
}

module.exports = {
  listDistrictsByState,
  listStates,
  listSubDistrictsByDistrict,
  listVillagesBySubDistrict
};
