import { Tabs } from 'expo-router/js-tabs';

import { useApp } from '../../state/AppProvider.tsx';
import { TabBar } from '../../ui/layout.tsx';

export default function TabsLayout() {
  const { data } = useApp();
  const badges = {
    planning: data.mealPlan.length,
    courses: data.shopping.filter((entry) => !entry.isChecked).length,
  };
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar {...props} badges={badges} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="planning" />
      <Tabs.Screen name="courses" />
      <Tabs.Screen name="parametres" />
    </Tabs>
  );
}
