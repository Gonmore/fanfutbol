import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { fantasyApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const LeagueJoin = () => {
  const { leagueId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [leagueName, setLeagueName] = useState('');

  useEffect(() => {
    const joinLeague = async () => {
      try {
        const inviteCode = searchParams.get('code');

        if (!inviteCode) {
          setError('Código de invitación no válido');
          setLoading(false);
          return;
        }

        // Intentar unirse a la liga usando el código
        const response = await fantasyApi.joinLeagueByCode(leagueId, inviteCode);
        setLeagueName(response.data?.message?.match(/liga "([^"]+)"/)?.[1] || 'la liga');
        setSuccess(true);

        // Redirigir a ligas después de 3 segundos
        setTimeout(() => {
          navigate('/leagues');
        }, 3000);

      } catch (error) {
        console.error('Error joining league:', error);
        setError(error.response?.data?.error || 'Error al unirse a la liga');
      } finally {
        setLoading(false);
      }
    };

    joinLeague();
  }, [leagueId, searchParams, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="large" />
          <p className="mt-4 text-gray-600">Uniéndose a la liga...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6 text-center">
          <div className="text-red-600 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Error al unirse a la liga
          </h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => navigate('/leagues')}
            className="btn btn-primary"
          >
            Volver a Ligas
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6 text-center">
          <div className="text-green-600 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            ¡Te has unido exitosamente!
          </h2>
          <p className="text-gray-600 mb-6">
            Ahora eres miembro de {leagueName}. Serás redirigido a la página de ligas en unos segundos.
          </p>
          <button
            onClick={() => navigate('/leagues')}
            className="btn btn-primary"
          >
            Ir a Mis Ligas
          </button>
        </div>
      </div>
    );
  }

  return null;
};

export default LeagueJoin;