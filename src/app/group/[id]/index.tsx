import {
  View, Text, FlatList, TouchableOpacity, ActivityIndicator,
  Alert, SectionList,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useExpenses, deleteExpense } from '../../../hooks/useExpenses';
import { useParticipants } from '../../../hooks/useParticipants';
import { useGroup } from '../../../hooks/useGroup';
import { formatAmount } from '../../../lib/settlement';
import type { Expense, Participant } from '../../../types';

function ExpenseRow({
  expense,
  participant,
  currency,
  onDelete,
}: {
  expense: Expense;
  participant: Participant | undefined;
  currency: string;
  onDelete: () => void;
}) {
  const date = new Date(expense.date);
  const dateStr = date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });

  return (
    <View className="bg-white rounded-xl px-4 py-3 mb-2 flex-row items-center">
      <View
        className="w-10 h-10 rounded-full items-center justify-center mr-3"
        style={{ backgroundColor: participant?.color ?? '#E5E7EB' }}
      >
        <Text className="text-white font-bold text-sm">
          {participant?.name.charAt(0).toUpperCase() ?? '?'}
        </Text>
      </View>

      <View className="flex-1">
        <Text className="text-base font-semibold text-gray-800" numberOfLines={1}>
          {expense.description}
        </Text>
        <Text className="text-xs text-gray-400">
          {participant?.name ?? '?'} · {dateStr} · {expense.category}
        </Text>
      </View>

      <Text className="text-base font-bold text-gray-800 mr-3">
        {formatAmount(expense.amount, currency)}
      </Text>

      <TouchableOpacity
        onPress={onDelete}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="trash-outline" size={18} color="#EF4444" />
      </TouchableOpacity>
    </View>
  );
}

export default function ExpensesScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { expenses, loading } = useExpenses(groupId);
  const { participants } = useParticipants(groupId);
  const { group } = useGroup(groupId);

  const participantMap = new Map(participants.map((p) => [p.id, p]));

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  function confirmDelete(expense: Expense) {
    Alert.alert(
      'Eliminar gasto',
      `¿Eliminar "${expense.description}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => deleteExpense(groupId, expense.id),
        },
      ],
    );
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      {/* Total header */}
      <View className="bg-primary px-6 py-4 flex-row justify-between items-center">
        <Text className="text-white/80 text-sm">Total gastos</Text>
        <TouchableOpacity
          onPress={() => router.push(`/group/${groupId}/invite`)}
          className="flex-row items-center gap-1"
        >
          <Ionicons name="share-outline" size={18} color="white" />
          <Text className="text-white text-sm font-semibold">Invitar</Text>
        </TouchableOpacity>
      </View>
      <View className="bg-primary px-6 pb-5">
        <Text className="text-white text-3xl font-bold">
          {formatAmount(total, group?.currency ?? 'EUR')}
        </Text>
        <Text className="text-white/60 text-sm mt-0.5">{expenses.length} gastos</Text>
      </View>

      {expenses.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <Ionicons name="receipt-outline" size={60} color="#D1D5DB" />
          <Text className="text-gray-400 text-lg font-semibold mt-4">Sin gastos aún</Text>
          <Text className="text-gray-400 text-sm mt-1">Añade el primer gasto del grupo</Text>
        </View>
      ) : (
        <FlatList
          data={expenses}
          keyExtractor={(e) => e.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <ExpenseRow
              expense={item}
              participant={participantMap.get(item.paidBy)}
              currency={group?.currency ?? 'EUR'}
              onDelete={() => confirmDelete(item)}
            />
          )}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        className="absolute bottom-6 right-6 bg-primary w-16 h-16 rounded-full items-center justify-center shadow-lg"
        style={{ elevation: 6 }}
        onPress={() => router.push(`/group/${groupId}/add-expense`)}
      >
        <Ionicons name="add" size={32} color="white" />
      </TouchableOpacity>
    </View>
  );
}
