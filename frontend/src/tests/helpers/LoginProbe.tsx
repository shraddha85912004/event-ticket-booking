import { useLocation } from 'react-router-dom';

export function LoginProbe() {
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  return <p>Login page (from: {from ?? 'nowhere'})</p>;
}
