import { useState } from 'react';
import { useNavigate } from 'react-router';
import { session } from '../features/auth/session.ts';

export function useSignOut() {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const signOut = async () => {
    setFailed(false);
    try {
      await session.signOut();
      await navigate('/');
    } catch {
      setFailed(true);
    }
  };
  return { signOut, failed };
}
