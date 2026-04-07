import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useExpenses } from '../../../hooks/useExpenses';
import { useParticipants } from '../../../hooks/useParticipants';
import { useGroup } from '../../../hooks/useGroup';
import { calculateSummaries, formatAmount } from '../../../lib/settlement';
import type { ParticipantSummary } from '../../../types';

function SummaryRow({
  summary,
  currency,
}: {
  summary: ParticipantSummary;
  currency: string;
}) {
  const { participant, totalPaid, totalShare, balance } = summary;
  const isPositive = balance >= 0;

  return (
    <View className="bg-white rounded-2xl p-4 mb-3">
      {/* Header */}
      <View className="flex-row items-center mb-3">
        <View
          className="w-10 h-10 rounded-full items-center justify-center mr-3"
          style={{ backgroundColor: participant.color }}
        >
          <Text className="text-white font-bold text-base">
            {participant.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View className="flex-1">
          <Text className="text-base font-bold text-gray-800">{participant.name}</Text>
          <Text className="text-xs text-gray-400">
            {participant.days} día{participant.days !== 1 ? 's' : ''} · factor {participant.factor}x
            · peso {(participant.days * participant.factor).toFixed(2)}
          </Text>
        </View>
        <View className={`px-3 py-1 rounded-full ${isPositive ? 'bg-green-50' : 'bg-red-50'}`}>
          <Text
            className={`text-sm font-bold ${isPositive ? 'text-green-600' : 'text-red-500'}`}
          >
            {isPositive ? '+' : ''}{formatAmount(balance, currency)}
          </Text>
        </View>
      </View>

      {/* Detail rows */}
      <View className="border-t border-gray-50 pt-3 gap-1.5">
        <View className="flex-row justify-between">
          <Text className="text-sm text-gray-400">Ha pagado</Text>
          <Text className="text-sm font-semibold text-gray-700">
            {formatAmount(totalPaid, currency)}
          </Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-sm text-gray-400">Le corresponde</Text>
          <Text className="text-sm font-semibold text-gray-700">
            {formatAmount(totalShare, currency)}
          </Text>
        </View>
        <View className="flex-row justify-between mt-1 pt-1 border-t border-gray-50">
          <Text className="text-sm font-semibold text-gray-600">
            {isPositive ? 'Le deben' : 'Debe'}
          </Text>
          <Text className={`text-sm font-bold ${isPositive ? 'text-green-600' : 'text-red-500'}`}>
            {formatAmount(Math.abs(balance), currency)}
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function SummaryScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const { expenses, loading: expLoading } = useExpenses(groupId);
  const { participants, loading: partLoading } = useParticipants(groupId);
  const { group } = useGroup(groupId);

  const loading = expLoading || partLoading;
  const summaries = calculateSummaries(participants, expenses);
  const currency = group?.currency ?? 'EUR';
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  if (participants.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-surface px-8">
        <Text className="text-gray-400 text-lg font-semibold text-center">
          Añade participantes para ver el resumen
        </Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerStyle={{ padding: 16 }}>
      {/* Global totals header */}
      <View className="bg-primary rounded-2xl p-5 mb-5">
        <Text className="text-white/70 text-sm mb-1">Total del grupo</Text>
        <Text className="text-white text-3xl font-bold">
          {formatAmount(totalExpenses, currency)}
        </Text>
        <View className="flex-row mt-3 gap-4">
          <View>
            <Text className="text-white/60 text-xs">Personas</Text>
            <Text className="text-white font-bold">{participants.length}</Text>
          </View>
          <View>
            <Text className="text-white/60 text-xs">Gastos</Text>
            <Text className="text-white font-bold">{expenses.length}</Text>
          </View>
          <View>
            <Text className="text-white/60 text-xs">Por unidad-día</Text>
            <Text className="text-white font-bold">
              {formatAmount(
                Math.round(
                  totalExpenses /
                    Math.max(1, participants.reduce((s, p) => s + p.days * p.factor, 0)),
                ),
                currency,
              )}
            </Text>
          </View>
        </View>
      </View>

      {/* Per-person summaries */}
      {summaries
        .sort((a, b) => b.balance - a.balance)
        .map((s) => (
          <SummaryRow key={s.participant.id} summary={s} currency={currency} />
        ))}
    </ScrollView>
  );
}
