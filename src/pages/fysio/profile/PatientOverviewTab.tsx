import { ArrowsOutIcon, ClipboardTextIcon, WarningIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { PainChart } from '@/components/charts/PainChart'
import { PainChartDialog } from '@/components/charts/PainChartDialog'
import { WeekGoalChart } from '@/components/charts/WeekGoalChart'
import { CurrentProgramList } from '@/components/fysio/CurrentProgramList'
import { FlagList } from '@/components/fysio/FlagList'
import { PhysioNotes } from '@/components/fysio/PhysioNotes'
import { RecentSessionsTable } from '@/components/fysio/RecentSessionsTable'
import { PainMap } from '@/components/pain/PainMap'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { painInfo, weekAdherence } from '@/lib/stats'
import { usePatient } from '@/state/app-context'

export function PatientOverviewTab() {
  const patient = usePatient(useParams().patientId)
  const [painOpen, setPainOpen] = useState(false)

  if (!patient.program.items.length)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ClipboardTextIcon />
          </EmptyMedia>
          <EmptyTitle>{patient.firstName} har inget program ännu</EmptyTitle>
          <EmptyDescription>Skapa ett program så kan du följa träning och smärta här.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild variant="default">
            <Link to="program">Skapa program</Link>
          </Button>
        </EmptyContent>
      </Empty>
    )

  const a = weekAdherence(patient)
  const pain = painInfo(patient)
  const pct = a.pct

  return (
    <>
      {pain && pain.last.pain > patient.painLimit && (
        <Alert variant="danger">
          <WarningIcon />
          <AlertTitle>Smärtan ligger över gränsen {patient.painLimit}/10</AlertTitle>
          <AlertDescription>Senast {pain.last.pain}/10. Överväg att sänka belastningen eller byta övning.</AlertDescription>
          <Button asChild size="sm" variant="default" className="col-start-2 mt-2 w-fit">
            <Link to="program">Justera program</Link>
          </Button>
        </Alert>
      )}

      {/*
        Two columns, so the short cards on the left don't stretch to the pain map's height.
        On lg the right column sets the height; the program card fills what's left and scrolls.
      */}
      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-3">
        <div className="flex flex-col gap-[18px] lg:col-span-2">
          <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2">
            <Card>
              <CardHeader className="mb-0">
                <CardTitle>Följsamhet</CardTitle>
                <CardDescription>Pass per vecka mot målet {patient.program.perWeek}</CardDescription>
                {pct != null && (
                  <CardAction>
                    <Badge variant={pct < 60 ? 'danger' : pct < 85 ? 'warning' : 'success'}>{pct < 60 ? 'Låg' : pct < 85 ? 'Sjunkande' : 'Bra'}</Badge>
                  </CardAction>
                )}
              </CardHeader>
              <div className="mt-1.5 flex items-center gap-2">
                <strong className="text-[2rem]">{pct ?? '–'} %</strong>
                <span className="text-[.9rem] text-muted-foreground">
                  {a.finishedWeeks ? `${a.done} av ${a.plan} pass, ${a.finishedWeeks === 1 ? 'vecka 1' : `vecka 1–${a.finishedWeeks}`}` : 'Ingen vecka avslutad än'}
                  <br />
                  Vecka {a.current.week} pågår: {a.current.done} av {a.current.plan} pass
                  {a.volume != null && (
                    <>
                      <br />
                      Snitt {a.volume} % av ordinerad mängd
                    </>
                  )}
                </span>
              </div>
              <WeekGoalChart patient={patient} />
            </Card>
            <Card>
              <CardHeader className="mb-0">
                <CardTitle>Smärta (VAS 0–10)</CardTitle>
                <CardDescription>Efter varje pass, 28 dagar</CardDescription>
                <CardAction className="flex items-center gap-1.5">
                  {pain && pain.trend > 0.5 ? <Badge variant="danger">Ökar</Badge> : pain && pain.trend < -0.5 ? <Badge variant="success">Minskar</Badge> : null}
                  <Button size="icon-sm" variant="ghost" aria-label="Förstora smärtgrafen och välj period" title="Förstora" onClick={() => setPainOpen(true)}>
                    <ArrowsOutIcon weight="bold" />
                  </Button>
                </CardAction>
              </CardHeader>
              <PainChart patient={patient} />
              <p className="text-[.9rem] text-muted-foreground">
                <span className="mr-1.5 inline-block w-4 border-t-2 border-dashed border-warning align-middle" />Smärtgräns {patient.painLimit}/10
              </p>
            </Card>
          </div>
          <Card className="flex flex-col lg:flex-1">
            <CardHeader className="mb-1">
              <CardTitle>Nuvarande träningsprogram</CardTitle>
              <CardDescription>Snitt per pass, senaste 14 dagarna</CardDescription>
              <CardAction>
                <Button asChild size="sm">
                  <Link to="program">Ändra program</Link>
                </Button>
              </CardAction>
            </CardHeader>
            <CurrentProgramList patient={patient} />
          </Card>
        </div>
        <div className="grid content-start gap-[18px]">
          <Card>
            <CardHeader>
              <CardTitle>Smärtkarta</CardTitle>
              <CardDescription>14 dagar, från pass och meddelanden</CardDescription>
            </CardHeader>
            <PainMap patient={patient} />
          </Card>
          <Card className="content-start">
            <CardHeader>
              <CardTitle>Att titta på</CardTitle>
              <CardDescription>Det {patient.firstName} har flaggat eller kommenterat, senaste 3 veckorna. Klicka för att läsa allt.</CardDescription>
            </CardHeader>
            <FlagList patient={patient} />
          </Card>
        </div>
      </div>

      <PhysioNotes patient={patient} />

      <RecentSessionsTable patient={patient} />
      {painOpen && <PainChartDialog patient={patient} onClose={() => setPainOpen(false)} />}
    </>
  )
}
