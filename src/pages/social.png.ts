import { social } from '../lib/social';
import profile from '../config/profile.json';
export const GET = () => social(profile.publication, 'Networks / Automation');
