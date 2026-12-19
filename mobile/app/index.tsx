import { Redirect } from 'expo-router';
import { useAuth } from '../store/auth';

export default function Index() {
  const token = useAuth((s) => s.token);
  const profile = useAuth((s) => s.profile);

  if (!token) return <Redirect href="/(auth)/welcome" />;
  if (!profile?.onboardingComplete) return <Redirect href="/(onboarding)" />;
  return <Redirect href="/(tabs)/dashboard" />;
}
