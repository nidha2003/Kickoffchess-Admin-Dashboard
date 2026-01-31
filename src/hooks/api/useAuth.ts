import { useMutation } from '@tanstack/react-query';
import { AuthAPI } from '@/services/api';

export function useLogin() {
  return useMutation({
    mutationFn: (passcode: string) => AuthAPI.login(passcode),
  });
}

export function useLogout() {
  return useMutation({
    mutationFn: async () => {
        AuthAPI.logout();
    },
  });
}
