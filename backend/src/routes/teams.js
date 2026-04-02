const express = require('express');
const { PrismaClient } = require('@prisma/client');
const router = express.Router();

const prisma = new PrismaClient();

async function getStadiumsByTeamApiId() {
  const key = `stadiums_${process.env.LEAGUE_ID || '344'}_${process.env.SEASON || '2026'}`;
  const cache = await prisma.apiCache.findUnique({ where: { key } });

  if (!cache) {
    return new Map();
  }

  try {
    const payload = JSON.parse(cache.data);
    return new Map(payload.map((item) => [item.teamApiId, item]));
  } catch (error) {
    console.error('Error parsing stadium cache:', error);
    return new Map();
  }
}

// GET /api/teams - devolver lista de equipos (id, name, logo, code)
router.get('/', async (req, res) => {
  try {
    const stadiumsByTeamApiId = await getStadiumsByTeamApiId();

    const teams = await prisma.team.findMany({
      select: {
        id: true,
        apiId: true,
        name: true,
        logo: true,
        code: true
      },
      orderBy: { name: 'asc' }
    });

    const data = teams.map((team) => {
      const stadium = stadiumsByTeamApiId.get(team.apiId) || null;

      return {
        id: team.id,
        name: team.name,
        logo: team.logo,
        code: team.code,
        stadium: stadium
          ? {
              name: stadium.stadiumName,
              city: stadium.city,
              address: stadium.address,
              capacity: stadium.capacity,
              surface: stadium.surface,
              image: stadium.image,
            }
          : null,
      };
    });

    res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching teams:', error);
    res.status(500).json({ success: false, message: 'Error fetching teams' });
  }
});

module.exports = router;