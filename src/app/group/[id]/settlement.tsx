import { useState, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Modal, FlatList,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useExpenses } from '../../../hooks/useExpenses';
import { useParticipants } from '../../../hooks/useParticipants';
import { useGroup } from '../../../hooks/useGroup';
import {
  calculateSummaries,
  calculateSettlements,
  recalculateWithLocked,
  formatAmount,
} from '../../../lib/settlement';
import type { Settlement, Participant } from '../../../types';

function PickerModal({
  visible,
  participants,
  excludeId,
  onSelect,
  onClose,
}: {
  visible: boolean;
  participants: Participant[];
  excludeId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const options = participants.filter((p) => p.id !== excludeId);
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View className="flex-1 bg-surface">
        <View className="flex-row items-center px-6 pt-6 pb-4 border-b border-gray-100">
          <TouchableOpacity onPress={onClose} className="mr-4">
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-gray-800">Pagar a...</Text>
        </View>
        <FlatList
          data={options}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              className="bg-white rounded-xl px-4 py-4 mb-2 flex-row items-center"
              onPress={() => {
                onSelect(item.id);
                onClose();
              }}
            >
              <View
                className="w-10 h-10 rounded-full items-center justify-center mr-3"
                style={{ backgroundColor: item.color }}
              >
                <Text className="text-white font-bold">
                  {item.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <Text className="text-base font-semibold text-gray-800">{item.name}</Text>
            </TouchableOpacity>
          )}
        />
      </View>
    </Modal>
  );
}

function SettlementCard({
  settlement,
  participants,
  currency,
  onReassign,
}: {
  settlement: Settlement;
  participants: Participant[];
  currency: string;
  onReassign: (settlementId: string, newToId: string) => void;
}) {
  const [showPicker, setShowPicker] = useState(false);

  const fromP = participants.find((p) => p.id === settlement.from);
  const toP = participants.find((p) => p.id === settlement.to);

  if (!fromP || !toP) return null;

  return (
    <View
      className={`bg-white rounded-2xl p-4 mb-3 ${settlement.locked ? 'border-2 border-primary' : ''}`}
    >
      {settlement.locked && (
        <View className="flex-row items-center gap-1 mb-2">
          <Ionicons name="lock-closed" size={12} color="#4F46E5" />
          <Text className="text-xs text-primary font-semibold">Reasignado manualmente</Text>
        </View>
      )}

      <View className="flex-row items-center">
        {/* Payer */}
        <View className="items-center" style={{ minWidth: 70 }}>
          <View
            className="w-12 h-12 rounded-full items-center justify-center mb-1"
            style={{ backgroundColor: fromP.color }}
          >
            <Text className="text-white font-bold text-lg">
              {fromP.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text className="text-xs text-gray-600 font-semibold text-center" numberOfLines={1}>
            {fromP.name}
          </Text>
        </View>

        {/* Arrow + amount */}
        <View className="flex-1 items-center px-2">
          <Text className="text-lg font-bold text-gray-800">
            {formatAmount(settlement.amount, currency)}
          </Text>
          <View className="flex-row items-center gap-1 mt-1">
            <View className="h-0.5 bg-gray-300 flex-1" />
            <Ionicons name="arrow-forward" size={16} color="#9CA3AF" />
          </View>
          <Text className="text-xs text-gray-400 mt-1">paga a</Text>
        </View>

        {/* Recipient (tappable) */}
        <TouchableOpacity
          className="items-center"
          style={{ minWidth: 70 }}
          onPress={() => setShowPicker(true)}
        >
          <View
            className="w-12 h-12 rounded-full items-center justify-center mb-1 border-2 border-dashed border-gray-300"
            style={{ backgroundColor: toP.color + '20' }}
          >
            <Text className="font-bold text-lg" style={{ color: toP.color }}>
              {toP.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="flex-row items-center gap-0.5">
            <Text className="text-xs text-gray-600 font-semibold text-center" numberOfLines={1}>
              {toP.name}
            </Text>
            <Ionicons name="chevron-down" size={12} color="#9CA3AF" />
          </View>
          <Text className="text-xs text-primary">cambiar</Text>
        </TouchableOpacity>
      </View>

      <PickerModal
        visible={showPicker}
        participants={participants}
        excludeId={settlement.from}
        onSelect={(newId) => onReassign(settlement.id, newId)}
        onClose={() => setShowPicker(false)}
      />
    </View>
  );
}

export default function SettlementScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const { expenses, loading: expLoading } = useExpenses(groupId);
  const { participants, loading: partLoading } = useParticipants(groupId);
  const { group } = useGroup(groupId);

  const loading = expLoading || partLoading;

  const summaries = useMemo(
    () => calculateSummaries(participants, expenses),
    [participants, expenses],
  );

  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [initialized, setInitialized] = useState(false);

  // Initialize settlements when data loads
  useMemo(() => {
    if (!loading && participants.length > 0 && !initialized) {
      setSettlements(calculateSettlements(summaries));
      setInitialized(true);
    }
  }, [loading, participants.length, initialized]);

  // Reset when expenses/participants change (but keep locked ones)
  useMemo(() => {
    if (initialized) {
      setSettlements((prev) => recalculateWithLocked(summaries, prev));
    }
  }, [summaries]);

  function handleReassign(settlementId: string, newToId: string) {
    setSettlements((prev) => {
      const updated = prev.map((s) =>
        s.id === settlementId ? { ...s, to: newToId, locked: true } : s,
      );
      return recalculateWithLocked(summaries, updated);
    });
  }

  function handleReset() {
    setSettlements(calculateSettlements(summaries));
  }

  const currency = group?.currency ?? 'EUR';
  const hasLocked = settlements.some((s) => s.locked);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  if (participants.length < 2) {
    return (
      <View className="flex-1 items-center justify-center bg-surface px-8">
        <Ionicons name="people-outline" size={64} color="#D1D5DB" />
        <Text className="text-gray-400 text-lg font-semibold mt-4 text-center">
          Necesitas al menos 2 personas para liquidar
        </Text>
      </View>
    );
  }

  if (settlements.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-surface px-8">
        <Ionicons name="checkmark-circle-outline" size={72} color="#10B981" />
        <Text className="text-2xl font-bold text-gray-800 mt-4">¡Todo igualado!</Text>
        <Text className="text-gray-400 text-center mt-2">
          No hay transferencias pendientes. Los gastos están equilibrados.
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Header info */}
        <View className="bg-primary rounded-2xl p-4 mb-5 flex-row items-center">
          <Ionicons name="information-circle-outline" size={20} color="white" />
          <Text className="text-white/90 text-sm ml-2 flex-1">
            Toca el destinatario para reasignar el pago a otra persona. El sistema recalculará automáticamente.
          </Text>
        </View>

        {settlements.map((s) => (
          <SettlementCard
            key={s.id}
            settlement={s}
            participants={participants}
            currency={currency}
            onReassign={handleReassign}
          />
        ))}

        {hasLocked && (
          <TouchableOpacity
            className="mt-2 mb-4 flex-row items-center justify-center gap-2 py-3"
            onPress={handleReset}
          >
            <Ionicons name="refresh-outline" size={18} color="#6B7280" />
            <Text className="text-gray-500 font-semibold">Restablecer asignaciones</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}
