import profile from '../config/profile.json';
export function month(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(value + '-01T00:00:00Z'),
  );
}
export const profileSearch = {
  section: 'Profile',
  title: 'About ' + profile.name,
  description: profile.introduction,
  body: [
    profile.location,
    profile.education.degree,
    profile.education.institution,
    ...profile.focus,
    ...profile.experience.map((e) => e.title + ' ' + e.employer),
    ...profile.credentials.map((c) => c.name + ' ' + c.issuer),
  ].join(' '),
};
