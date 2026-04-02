const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

// Equipos de la Liga Profesional del Fútbol Boliviano
const bolivianTeams = [
  {
    name: 'Club Bolívar',
    shortName: 'BOL',
    code: 'BOL',
    logo: 'https://media.api-sports.io/football/teams/2817.png',
    founded: 1925,
    venue: 'Estadio Hernando Siles',
    city: 'La Paz',
    country: 'Bolivia',
    apiId: 2817
  },
  {
    name: 'The Strongest',
    shortName: 'STR',
    code: 'STR',
    logo: 'https://media.api-sports.io/football/teams/2818.png',
    founded: 1908,
    venue: 'Estadio Hernando Siles',
    city: 'La Paz',
    country: 'Bolivia',
    apiId: 2818
  },
  {
    name: 'Club Jorge Wilstermann',
    shortName: 'WIL',
    code: 'WIL',
    logo: 'https://media.api-sports.io/football/teams/2819.png',
    founded: 1949,
    venue: 'Estadio Félix Capriles',
    city: 'Cochabamba',
    country: 'Bolivia',
    apiId: 2819
  },
  {
    name: 'Club Universitario de Sucre',
    shortName: 'SUC',
    code: 'SUC',
    logo: 'https://media.api-sports.io/football/teams/2820.png',
    founded: 1939,
    venue: 'Estadio Olímpico Patria',
    city: 'Sucre',
    country: 'Bolivia',
    apiId: 2820
  },
  {
    name: 'Club Blooming',
    shortName: 'BLO',
    code: 'BLO',
    logo: 'https://media.api-sports.io/football/teams/2821.png',
    founded: 1946,
    venue: 'Estadio Ramón Tahuichi Aguilera',
    city: 'Santa Cruz',
    country: 'Bolivia',
    apiId: 2821
  },
  {
    name: 'Oriente Petrolero',
    shortName: 'ORI',
    code: 'ORI',
    logo: 'https://media.api-sports.io/football/teams/2822.png',
    founded: 1955,
    venue: 'Estadio Ramón Tahuichi Aguilera',
    city: 'Santa Cruz',
    country: 'Bolivia',
    apiId: 2822
  },
  {
    name: 'Real Potosí',
    shortName: 'POT',
    code: 'POT',
    logo: 'https://media.api-sports.io/football/teams/2823.png',
    founded: 1941,
    venue: 'Estadio Víctor Agustín Ugarte',
    city: 'Potosí',
    country: 'Bolivia',
    apiId: 2823
  },
  {
    name: 'CD San José',
    shortName: 'SJO',
    code: 'SJO',
    logo: 'https://media.api-sports.io/football/teams/2824.png',
    founded: 1942,
    venue: 'Estadio Jesús Bermúdez',
    city: 'Oruro',
    country: 'Bolivia',
    apiId: 2824
  },
  {
    name: 'Club Aurora',
    shortName: 'AUR',
    code: 'AUR',
    logo: 'https://media.api-sports.io/football/teams/2825.png',
    founded: 1935,
    venue: 'Estadio Félix Capriles',
    city: 'Cochabamba',
    country: 'Bolivia',
    apiId: 2825
  },
  {
    name: 'Nacional Potosí',
    shortName: 'NAC',
    code: 'NAC',
    logo: 'https://media.api-sports.io/football/teams/2826.png',
    founded: 1942,
    venue: 'Estadio Víctor Agustín Ugarte',
    city: 'Potosí',
    country: 'Bolivia',
    apiId: 2826
  },
  {
    name: 'Club Always Ready',
    shortName: 'ALW',
    code: 'ALW',
    logo: 'https://media.api-sports.io/football/teams/8603.png',
    founded: 1933,
    venue: 'Estadio Municipal de Villa Ingenio',
    city: 'El Alto',
    country: 'Bolivia',
    apiId: 8603
  },
  {
    name: 'Club Guabirá',
    shortName: 'GUA',
    code: 'GUA',
    logo: 'https://media.api-sports.io/football/teams/8604.png',
    founded: 1962,
    venue: 'Estadio Gilberto Parada',
    city: 'Montero',
    country: 'Bolivia',
    apiId: 8604
  },
  {
    name: 'Real Tomayapo',
    shortName: 'TOM',
    code: 'TOM',
    logo: 'https://media.api-sports.io/football/teams/19426.png',
    founded: 1978,
    venue: 'Estadio IV Centenario',
    city: 'Tarija',
    country: 'Bolivia',
    apiId: 19426
  },
  {
    name: 'Independiente Petrolero',
    shortName: 'IND',
    code: 'IND',
    logo: 'https://media.api-sports.io/football/teams/8605.png',
    founded: 1932,
    venue: 'Estadio Olímpico Patria',
    city: 'Sucre',
    country: 'Bolivia',
    apiId: 8605
  },
  {
    name: 'GV San José',
    shortName: 'GVS',
    code: 'GVS',
    logo: 'https://media.api-sports.io/football/teams/8606.png',
    founded: 1978,
    venue: 'Estadio Samuel Vaca',
    city: 'Oruro',
    country: 'Bolivia',
    apiId: 8606
  },
  {
    name: 'FC Universitario',
    shortName: 'UNI',
    code: 'UNI',
    logo: 'https://media.api-sports.io/football/teams/8607.png',
    founded: 1994,
    venue: 'Estadio Hernando Siles',
    city: 'La Paz',
    country: 'Bolivia',
    apiId: 8607
  }
]

// Jugadores de ejemplo para algunos equipos
const samplePlayers = [
  // Bolívar
  { name: 'Carlos Lampe', position: 'GK', teamCode: 'BOL', apiId: 100001, age: 36 },
  { name: 'José Sagredo', position: 'DEF', teamCode: 'BOL', apiId: 100002, age: 28 },
  { name: 'Leonel Justiniano', position: 'MID', teamCode: 'BOL', apiId: 100003, age: 35 },
  { name: 'Bruno Sávio', position: 'FOR', teamCode: 'BOL', apiId: 100004, age: 29 },
  
  // The Strongest
  { name: 'Daniel Vaca', position: 'GK', teamCode: 'STR', apiId: 100005, age: 32 },
  { name: 'Gonzalo Castillo', position: 'DEF', teamCode: 'STR', apiId: 100006, age: 31 },
  { name: 'Jaime Arrascaita', position: 'MID', teamCode: 'STR', apiId: 100007, age: 36 },
  { name: 'Enrique Triverio', position: 'FOR', teamCode: 'STR', apiId: 100008, age: 34 },
  
  // Wilstermann
  { name: 'Arnaldo Giménez', position: 'GK', teamCode: 'WIL', apiId: 100009, age: 37 },
  { name: 'Edward Zenteno', position: 'DEF', teamCode: 'WIL', apiId: 100010, age: 33 },
  { name: 'Cristian Chávez', position: 'MID', teamCode: 'WIL', apiId: 100011, age: 30 },
  { name: 'Serginho', position: 'FOR', teamCode: 'WIL', apiId: 100012, age: 35 }
]

async function main() {
  console.log('🌱 Iniciando seed de la base de datos...')

  try {
    // 1. Limpiar datos existentes (en orden por dependencias)
    console.log('🧹 Limpiando datos existentes...')
    await prisma.fantasySelection.deleteMany()
    await prisma.transfer.deleteMany()
    await prisma.fantasyTeam.deleteMany()
    await prisma.fantasyLeague.deleteMany()
    await prisma.playerStats.deleteMany()
    await prisma.player.deleteMany()
    await prisma.fixture.deleteMany()
    await prisma.round.deleteMany()
    await prisma.team.deleteMany()
    await prisma.competition.deleteMany()
    await prisma.user.deleteMany()

    // 2. Crear usuario administrador
    console.log('👤 Creando usuario administrador...')
    const adminPassword = await bcrypt.hash('admin123', 10)
    const admin = await prisma.user.create({
      data: {
        email: 'admin@fanfutbol.com',
        password: adminPassword,
        firstName: 'Admin',
        lastName: 'FanFutbol',
        role: 'ADMIN',
        isActive: true,
        emailVerified: true,
      }
    })
    console.log('✅ Usuario administrador creado:', admin.email)

    // 3. Crear usuarios de prueba
    console.log('👥 Creando usuarios de prueba...')
    const userPassword = await bcrypt.hash('user123', 10)
    const testUsers = []
    
    for (let i = 1; i <= 5; i++) {
      const user = await prisma.user.create({
        data: {
          email: `user${i}@fanfutbol.com`,
          password: userPassword,
          firstName: `Usuario`,
          lastName: `${i}`,
          role: 'USER',
          isActive: true,
          emailVerified: true,
        }
      })
      testUsers.push(user)
    }
    console.log('✅ Usuarios de prueba creados:', testUsers.length)

    // 4. Crear la competición boliviana
    console.log('🏆 Creando competición boliviana...')
    const competition = await prisma.competition.create({
      data: {
        name: 'Liga Profesional del Fútbol Boliviano',
        country: 'Bolivia',
        logo: 'https://media.api-sports.io/football/leagues/394.png',
        flag: 'https://media.api-sports.io/flags/bo.svg',
        season: 2024,
        apiId: 394,
        type: 'LEAGUE',
        current: true,
        startDate: new Date('2024-02-15'),
        endDate: new Date('2024-11-30'),
      }
    })
    console.log('✅ Competición creada:', competition.name)

    // 5. Crear equipos
    console.log('⚽ Creando equipos bolivianos...')
    const teams = []
    
    for (const teamData of bolivianTeams) {
      const team = await prisma.team.create({
        data: {
          name: teamData.name,
          shortName: teamData.shortName,
          code: teamData.code,
          logo: teamData.logo,
          founded: teamData.founded,
          venue: teamData.venue,
          city: teamData.city,
          country: teamData.country,
          apiId: teamData.apiId,
          competition: {
            connect: { id: competition.id }
          }
        }
      })
      teams.push(team)
    }
    console.log('✅ Equipos creados:', teams.length)

    // 6. Crear jugadores de ejemplo
    console.log('👨‍⚽ Creando jugadores de ejemplo...')
    const players = []
    
    for (const playerData of samplePlayers) {
      const team = teams.find(t => t.code === playerData.teamCode)
      if (team) {
        const player = await prisma.player.create({
          data: {
            name: playerData.name,
            firstName: playerData.name.split(' ')[0],
            lastName: playerData.name.split(' ').slice(1).join(' '),
            position: playerData.position,
            age: playerData.age,
            apiId: playerData.apiId,
            currentPrice: Math.random() * 8 + 4, // Precio entre 4-12
            totalPoints: Math.floor(Math.random() * 50),
            team: {
              connect: { id: team.id }
            }
          }
        })
        players.push(player)
      }
    }
    console.log('✅ Jugadores creados:', players.length)

    // 7. Crear una ronda de ejemplo
    console.log('🔄 Creando ronda de ejemplo...')
    const round = await prisma.round.create({
      data: {
        name: 'Jornada 1',
        type: 'REGULAR',
        startDate: new Date(),
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Una semana después
        competition: {
          connect: { id: competition.id }
        }
      }
    })
    console.log('✅ Ronda creada:', round.name)

    // 8. Crear liga fantasy de ejemplo
    console.log('🏆 Creando liga fantasy de ejemplo...')
    const fantasyLeague = await prisma.fantasyLeague.create({
      data: {
        name: 'Liga Principal Bolivia',
        description: 'Liga oficial de Fantasy Fútbol boliviano',
        type: 'PUBLIC',
        maxParticipants: 1000,
        entryFee: 0,
        prizePool: 0,
        isActive: true,
        competition: {
          connect: { id: competition.id }
        },
        creator: {
          connect: { id: admin.id }
        }
      }
    })
    console.log('✅ Liga fantasy creada:', fantasyLeague.name)

    // 9. Crear equipos fantasy de ejemplo para los usuarios
    console.log('🎮 Creando equipos fantasy de ejemplo...')
    for (let i = 0; i < testUsers.length; i++) {
      const fantasyTeam = await prisma.fantasyTeam.create({
        data: {
          name: `Equipo ${testUsers[i].firstName}`,
          totalValue: 100.0,
          totalPoints: 0,
          transfersRemaining: 2,
          user: {
            connect: { id: testUsers[i].id }
          },
          league: {
            connect: { id: fantasyLeague.id }
          }
        }
      })
      console.log(`✅ Equipo fantasy creado para ${testUsers[i].firstName}`)
    }

    console.log('')
    console.log('🎉 ¡Seed completado exitosamente!')
    console.log('')
    console.log('📊 Resumen de datos creados:')
    console.log(`   • 1 Competición: ${competition.name}`)
    console.log(`   • ${teams.length} Equipos bolivianos`)
    console.log(`   • ${players.length} Jugadores de ejemplo`)
    console.log(`   • 1 Ronda de ejemplo`)
    console.log(`   • 1 Liga fantasy pública`)
    console.log(`   • ${testUsers.length + 1} Usuarios (1 admin + ${testUsers.length} usuarios)`)
    console.log(`   • ${testUsers.length} Equipos fantasy`)
    console.log('')
    console.log('🔑 Credenciales de acceso:')
    console.log('   Admin: admin@fanfutbol.com / admin123')
    console.log('   Usuarios: user1@fanfutbol.com / user123 (user1-user5)')
    console.log('')

  } catch (error) {
    console.error('❌ Error durante el seed:', error)
    throw error
  }
}

main()
  .catch((e) => {
    console.error('❌ Error fatal:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })