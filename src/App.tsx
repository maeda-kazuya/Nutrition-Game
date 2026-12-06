import { useEffect, useMemo, useReducer } from 'react'
import { gameData } from '@/data'
import { createReducer, initialState } from '@/state/game'
import { loadSave, recordResult, writeSave } from '@/state/save'
import { pickTip, scoreStage, stageContext } from '@/state/session'
import { Kitchen } from './ui/screens/Kitchen'
import { Result } from './ui/screens/Result'
import { StageSelect } from './ui/screens/StageSelect'
import { TitleScreen } from './ui/screens/TitleScreen'

const reducer = createReducer(gameData)

function App() {
  const [state, dispatch] = useReducer(reducer, undefined, () => initialState(loadSave()))
  const stage = gameData.stages.find((s) => s.id === state.stageId)
  const ctx = useMemo(() => (stage ? stageContext(gameData, stage) : undefined), [stage])

  useEffect(() => {
    writeSave(state.save)
  }, [state.save])

  // 画面が変わったら上から見せる
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [state.screen])

  if (state.screen === 'stage-select') {
    return (
      <StageSelect
        data={gameData}
        save={state.save}
        onStart={(stageId) => dispatch({ type: 'start-stage', stageId })}
        onBack={() => dispatch({ type: 'go-title' })}
      />
    )
  }

  if (state.screen === 'title' || !ctx) {
    return <TitleScreen data={gameData} onStart={() => dispatch({ type: 'go-stage-select' })} />
  }

  if (state.screen === 'result') {
    const next = [...gameData.stages].sort((a, b) => a.order - b.order).find((s) => s.order > ctx.stage.order)
    return (
      <Result
        data={gameData}
        ctx={ctx}
        state={state}
        onRetry={() => dispatch({ type: 'retry' })}
        onStageSelect={() => dispatch({ type: 'go-stage-select' })}
        onNext={next ? () => dispatch({ type: 'start-stage', stageId: next.id }) : undefined}
      />
    )
  }

  const serve = () => {
    const result = scoreStage(gameData, ctx, state.menus)
    const tip = result.stars > 0 ? pickTip(gameData.tips, ctx.stage, state.save) : undefined
    const save = recordResult(
      state.save,
      ctx.stage.id,
      { bestScore: result.total, stars: result.stars },
      tip?.id,
      new Date(),
    )
    dispatch({ type: 'serve', save, tipId: tip?.id })
  }

  return <Kitchen data={gameData} ctx={ctx} state={state} dispatch={dispatch} onServe={serve} />
}

export default App
