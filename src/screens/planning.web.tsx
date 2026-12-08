import { Redirect } from 'expo-router';

/** Sur le web, le planning est sur la même page que les courses. */
export default function Planning() {
  return <Redirect href="/courses" />;
}
