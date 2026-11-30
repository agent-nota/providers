import providers from '@agent-nota/providers';
import { normalizeProviders, type ProviderDictionary } from '@/lib/catalog';

export const providerDictionary: ProviderDictionary = providers;
export const providerEntries = normalizeProviders(providers);
