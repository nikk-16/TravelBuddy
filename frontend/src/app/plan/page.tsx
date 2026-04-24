import { PlanView } from './PlanView'

interface Props {
  searchParams: Promise<{ to?: string; from?: string }>
}

export default async function PlanPage({ searchParams }: Props) {
  const params = await searchParams
  return (
    <PlanView
      initialDestination={params.to ? decodeURIComponent(params.to) : undefined}
      initialOrigin={params.from ? decodeURIComponent(params.from) : undefined}
    />
  )
}
