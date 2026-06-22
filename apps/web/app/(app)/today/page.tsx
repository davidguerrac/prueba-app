import type { Metadata } from 'next'
import {
  mockUser,
  mockIri,
  mockMorningBrief,
  mockIriComponents,
  mockBodyComposition,
  mockNutrition,
  mockTraining,
  mockSleepRecovery,
  mockWeeklyPriority,
} from '@/lib/mock/dashboard'
import { DashboardHeader }      from '@/components/dashboard/DashboardHeader'
import { MorningBriefCard }     from '@/components/dashboard/MorningBriefCard'
import { IriOverviewCard }      from '@/components/dashboard/IriOverviewCard'
import { BodyCompositionCard }  from '@/components/dashboard/BodyCompositionCard'
import { NutritionCard }        from '@/components/dashboard/NutritionCard'
import { TrainingCard }         from '@/components/dashboard/TrainingCard'
import { SleepRecoveryCard }    from '@/components/dashboard/SleepRecoveryCard'
import { WeeklyPriorityCard }   from '@/components/dashboard/WeeklyPriorityCard'
import { CoachAccessButton }    from '@/components/dashboard/CoachAccessButton'

export const metadata: Metadata = { title: 'Hoy' }

// Always fresh — Morning Brief must reflect today's data
export const revalidate = 0

export default function TodayPage() {
  return (
    <div
      className="min-h-screen pb-24"
      style={{ backgroundColor: 'var(--color-bg)' }}
    >
      {/* ── Header ──────────────────────────────────────────────────── */}
      <DashboardHeader
        name={mockUser.name}
        iri={mockIri.current}
        iriTrend={mockIri.trend}
      />

      {/* ── Card stack ──────────────────────────────────────────────── */}
      <div className="px-4 pt-4 space-y-4">
        <MorningBriefCard
          recoveryScore={mockMorningBrief.recoveryScore}
          sleepDuration={mockMorningBrief.sleepDuration}
          priority={mockMorningBrief.priority}
          decision={mockMorningBrief.decision}
        />

        <IriOverviewCard
          current={mockIri.current}
          previousWeek={mockIri.previousWeek}
          trend={mockIri.trend}
          history={mockIri.history}
          components={mockIriComponents}
        />

        <BodyCompositionCard
          weight={mockBodyComposition.weight}
          bodyFat={mockBodyComposition.bodyFat}
          waist={mockBodyComposition.waist}
          weightTrend={mockBodyComposition.weightTrend}
          bodyFatTrend={mockBodyComposition.bodyFatTrend}
          waistTrend={mockBodyComposition.waistTrend}
          history={mockBodyComposition.history}
        />

        <NutritionCard
          calories={mockNutrition.calories}
          protein={mockNutrition.protein}
          carbs={mockNutrition.carbs}
          fat={mockNutrition.fat}
        />

        <TrainingCard
          weeklyWorkouts={mockTraining.weeklyWorkouts}
          weeklyRunning={mockTraining.weeklyRunning}
          footballSessions={mockTraining.footballSessions}
          strengthProgress={mockTraining.strengthProgress}
        />

        <SleepRecoveryCard
          avgSleep={mockSleepRecovery.avgSleep}
          recoveryScore={mockSleepRecovery.recoveryScore}
          restingHeartRate={mockSleepRecovery.restingHeartRate}
          hrvTrend={mockSleepRecovery.hrvTrend}
          history={mockSleepRecovery.history}
        />

        <WeeklyPriorityCard
          focus={mockWeeklyPriority.focus}
          priorities={mockWeeklyPriority.priorities}
        />

        <CoachAccessButton />
      </div>
    </div>
  )
}
