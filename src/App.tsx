import Board from './module/Board'
import bombomb from '../public/images/bobomb-color.gif'
import { BombombBackground } from './components/BobombBackground'
import { GameStateProvider } from './context/GameStateContext'

function App() {
  return (
      <GameStateProvider>
         <div className='p-8'>
            <header className={`flex flex-col w-full justify-center items-center gap-2 text-center`}>
                  <h1 className='text-4xl sm:text-6xl font-sans font-bold'>Bombsnifferdle</h1>
                  <p className='text-lg'>Taking on the mantle of <a href='https://github.com/natewbrooks/bombsniffer' className='underline'>Bombsniffer</a>, my 2021 Minesweeper.</p>
            </header>
               <BombombBackground bombomb={bombomb}/>
            <main className='flex items-center justify-center pt-6'>
                  <Board/>
            </main>
         </div>
      </GameStateProvider>
  )
}

export default App
