const { prisma } = require('./prisma');

function clampResultLimit(limit) {
  return Math.min(Math.max(Number(limit) || 10, 1), 20);
}

function formatVillageAddress(village) {
  return {
    value: String(village.id),
    label: village.name,
    fullAddress: `${village.name}, ${village.subDistrict.name}, ${village.subDistrict.district.name}, ${village.subDistrict.district.state.name}, India`,
    hierarchy: {
      village: village.name,
      subDistrict: village.subDistrict.name,
      district: village.subDistrict.district.name,
      state: village.subDistrict.district.state.name,
      country: 'India'
    }
  };
}

function formatSubDistrictAddress(subDistrict) {
  return {
    value: String(subDistrict.id),
    label: subDistrict.name,
    fullAddress: `${subDistrict.name}, ${subDistrict.district.name}, ${subDistrict.district.state.name}, India`,
    hierarchy: {
      village: '',
      subDistrict: subDistrict.name,
      district: subDistrict.district.name,
      state: subDistrict.district.state.name,
      country: 'India'
    }
  };
}

function formatDistrictAddress(district) {
  return {
    value: String(district.id),
    label: district.name,
    fullAddress: `${district.name}, ${district.state.name}, India`,
    hierarchy: {
      village: '',
      subDistrict: '',
      district: district.name,
      state: district.state.name,
      country: 'India'
    }
  };
}

function formatStateAddress(state) {
  return {
    value: String(state.id),
    label: state.name,
    fullAddress: `${state.name}, India`,
    hierarchy: {
      village: '',
      subDistrict: '',
      district: '',
      state: state.name,
      country: 'India'
    }
  };
}

async function autocompleteLocations({ query, hierarchyLevel = 'village', limit }) {
  const searchTerm = String(query || '').trim();
  const resultLimit = clampResultLimit(limit);

  if (!searchTerm) {
    return [];
  }

  const normalizedLevel = String(hierarchyLevel).trim().toLowerCase();

  if (normalizedLevel === 'state') {
    const rows = await prisma.state.findMany({
      where: {
        name: {
          contains: searchTerm,
          mode: 'insensitive'
        }
      },
      orderBy: { name: 'asc' },
      take: resultLimit
    });

    return rows.map(formatStateAddress);
  }

  if (normalizedLevel === 'district') {
    const rows = await prisma.district.findMany({
      where: {
        name: {
          contains: searchTerm,
          mode: 'insensitive'
        }
      },
      include: {
        state: true
      },
      orderBy: { name: 'asc' },
      take: resultLimit
    });

    return rows.map(formatDistrictAddress);
  }

  if (normalizedLevel === 'subdistrict' || normalizedLevel === 'sub-district') {
    const rows = await prisma.subDistrict.findMany({
      where: {
        name: {
          contains: searchTerm,
          mode: 'insensitive'
        }
      },
      include: {
        district: {
          include: {
            state: true
          }
        }
      },
      orderBy: { name: 'asc' },
      take: resultLimit
    });

    return rows.map(formatSubDistrictAddress);
  }

  const villages = await prisma.village.findMany({
    where: {
      name: {
        contains: searchTerm,
        mode: 'insensitive'
      }
    },
    include: {
      subDistrict: {
        include: {
          district: {
            include: {
              state: true
            }
          }
        }
      }
    },
    orderBy: { name: 'asc' },
    take: resultLimit
  });

  return villages.map(formatVillageAddress);
}

module.exports = {
  autocompleteLocations
};
