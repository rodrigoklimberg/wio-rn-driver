import axios from 'axios';
import { useMutation } from '@tanstack/react-query';
import { env } from '../../../config/env';
import { useServerConfigStore, type ServerConfig } from '../../../stores/server-config-store';
import { setBaseUrl } from '../../../lib/api';

export const useSelectServer = () => {
  const setConfig = useServerConfigStore((s) => s.setConfig);

  return useMutation({
    mutationFn: async (companyCode: string): Promise<ServerConfig> => {
      const response = await axios.get<ServerConfig>(
        `${env.configBaseUrl}/${companyCode}`,
        { headers: { 'X-Api-Key': env.configApiKey } },
      );
      return response.data;
    },
    onSuccess: (data) => {
      setConfig(data);
      setBaseUrl(data.apiUrl);
    },
  });
};
