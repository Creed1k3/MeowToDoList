import { Bar, Row, Stage, Window, type Act } from '../../kit'
import './scene.css'

type Scene = {
  draft: string
  created: boolean
  editing: boolean
  time: string
  scheduled: boolean
  done: boolean
}

const title = 'Отвести кошку к врачу'
const initial: Scene = { draft: '', created: false, editing: false, time: '', scheduled: false, done: false }
const poster: Scene = { ...initial, created: true, scheduled: true, time: '16:00', done: true }

async function schedule(act: Act<Scene>) {
  await act.wait(750)
  await act.click({ at: 'draft' })
  await act.type('draft', title, { interval: 55 })
  await act.wait(350)
  await act.click({ at: 'add' })
  await act.set({ draft: '', created: true })
  act.mark('created')
  await act.wait(950)
  await act.click({ at: 'task' })
  await act.set({ editing: true })
  act.mark('editor')
  await act.wait(850)
  await act.click({ at: 'time' })
  await act.type('time', '16:00', { interval: 180 })
  await act.wait(850)
  await act.click({ at: 'save' })
  await act.set({ editing: false, scheduled: true })
  act.mark('countdown')
  await act.wait(1450)
  await act.click({ at: 'complete' })
  await act.set({ done: true })
  act.mark('completed')
  await act.move({ at: 'task', x: .88, y: 1.65 })
  await act.wait(2000)
}

export default function CountdownDemo() {
  return (
    <Stage width={640} height={338} compact={{ below: 545, width: 358, height: 338 }}
      initial={initial} poster={poster} script={schedule} play="once"
      cursor={{ at: { x: 310, y: 250 }, style: 'large' }} className="meow-demo">
      {scene => (
        <Window title="MeowToDoList" className="demo-window">
          <div className="demo-list">
            <div className="demo-day">Сегодня</div>
            <div className="demo-add">
              <div className="demo-draft" data-target="draft" data-cursor="text" data-empty={!scene.draft}>
                {scene.draft || 'Что нужно сделать?'}
              </div>
              <div className="demo-add-button" data-target="add" data-cursor="pointer">Добавить</div>
            </div>
            <div className="demo-task" data-created={scene.created} data-done={scene.done}>
              <span className="demo-check" data-target="complete" data-cursor="pointer">
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.3 8 3 3.2 6.4-6.4" /></svg>
              </span>
              <div>
                <strong data-target="task" data-cursor="pointer">{title}</strong>
                <div className="demo-status" data-scheduled={scene.scheduled}>
                  <span className="demo-time">в {scene.time || '16:00'}</span>
                  <span className="demo-countdown">Через 2 ч 15 мин</span>
                  <span className="demo-done-status">Выполнено</span>
                </div>
              </div>
            </div>
            <div className="demo-neighbors">
              <Row pad={12} title={<Bar w={100} h={8} r={4} />} />
              <Row pad={12} title={<Bar w={75} h={8} r={4} />} />
            </div>
          </div>
          <div className="demo-dim" data-open={scene.editing} />
          <div className="demo-editor" data-open={scene.editing}>
            <div className="demo-editor-title">Карточка задачи</div>
            <p>{title}</p>
            <div className="demo-fields">
              <div className="demo-field">
                <span>Время</span>
                <div className="demo-input" data-target="time" data-cursor="text">{scene.time || '– – : – –'}</div>
              </div>
              <div className="demo-save" data-target="save" data-cursor="pointer">Сохранить</div>
            </div>
          </div>
        </Window>
      )}
    </Stage>
  )
}
