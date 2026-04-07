import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMyGroups } from '../hooks/useGroup';
import { useAuthStore } from '../store/authStore';
import type { Group } from '../types';

function GroupCard({ group }: { group: Group }) {
  const router = useRouter();
  return (
    <TouchableOpacity
      className="bg-white rounded-2xl p-4 mb-3 shadow-sm flex-row items-center justify-between"
      onPress={() => router.push(`/group/${group.id}`)}
      activeOpacity={0.7}
    >
      <View className="flex-1">
        <Text className="text-lg font-bold text-gray-800">{group.name}</Text>
        <Text className="text-sm text-gray-400 mt-0.5">Código: {group.code}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const uid = useAuthStore((s) => s.uid);
  const { groups, loading } = useMyGroups();

  if (!uid || loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface px-4 pt-4">
      {groups.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <Ionicons name="people-outline" size={72} color="#D1D5DB" />
          <Text className="text-xl font-bold text-gray-400 mt-4">Sin grupos todavía</Text>
          <Text className="text-gray-400 mt-1 text-center px-8">
            Crea un grupo o únete con el código de un amigo
          </Text>
        </View>
      ) : (
        <FlatList
          data={groups}
          keyExtractor={(g) => g.id}
          renderItem={({ item }) => <GroupCard group={item} />}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Bottom action buttons */}
      <View className="flex-row gap-3 pb-8 pt-4">
        <TouchableOpacity
          className="flex-1 bg-primary rounded-2xl py-4 items-center flex-row justify-center gap-2"
          onPress={() => router.push('/create-group')}
        >
          <Ionicons name="add-circle-outline" size={20} color="white" />
          <Text className="text-white font-bold text-base">Crear grupo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="flex-1 bg-white border border-primary rounded-2xl py-4 items-center flex-row justify-center gap-2"
          onPress={() => router.push('/join-group')}
        >
          <Ionicons name="qr-code-outline" size={20} color="#4F46E5" />
          <Text className="text-primary font-bold text-base">Unirme</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
