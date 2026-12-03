import { Bar, Row, Stage, Window, type Act } from '../../kit'
import './scene.css'

type Scene = { editing: boolean; time: string; saved: boolean }

const initial: Scene = { editing: false, time: '', saved: false }
const poster: Scene = { editing: false, time: '16:00', saved: true }

async function schedule(act: Act<Scene>) {
  await act.wait(1000)
  await act.click({ at: 'task' })
  await act.set({ editing: true })
  act.mark('editor')
  await act.wait(850)
  await act.click({ at: 'time' })
  await act.type('time', '16:00', { interval: 180 })
  await act.wait(850)
  await act.click({ at: 'save' })
  await act.set({ editing: false, saved: true })
  act.mark('countdown')
  await act.move({ at: 'task', x: .93, y: 1.65 })
  await act.wait(2600)
}

export default function CountdownDemo() {
  return (
    <Stage width={640} height={300} compact={{ below: 545, width: 358, height: 300 }}
      initial={initial} poster={poster} script={schedule} play="once"
      cursor={{ at: { x: 310, y: 250 }, style: 'large' }} className="meow-demo">
      {scene => (
        <Window title="MeowToDoList" className="demo-window">
          <div className="demo-list">
            <div className="demo-day">Сегодня</div>
            <div className="demo-task" data-target="task" data-cursor="pointer">
              <span className="demo-check" />
              <div>
                <strong>Отвести кошку к врачу</strong>
                <div className="demo-status" data-saved={scene.saved}>
                  <span className="demo-time">в 16:00</span><span>Через 2 ч 15 мин</span>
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
            <p>Отвести кошку к врачу</p>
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
