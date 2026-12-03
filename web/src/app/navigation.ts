import type { IconName } from '../shared/brand'

export type AppSection = 'explore' | 'contribute' | 'me'
export type PlaceholderSection = Exclude<AppSection, 'explore'> | 'ask' | 'help'

export const navigation: { id: AppSection; label: string; icon: IconName }[] = [
  { id: 'explore', label: 'Explore', icon: 'map' },
  { id: 'contribute', label: 'Contribute', icon: 'add' },
  { id: 'me', label: 'Me', icon: 'me' },
]
