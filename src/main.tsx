import {createRoot} from 'react-dom/client'
import App from './App'
import {bootstrap} from './state/db'
import {readyFonts} from './art/assets'
import {initAnalytics} from './firebase'
import './styles/base.css'
import './styles/studio.css'
import './styles/workspace.css'
import './styles/tools.css'
import './styles/mobile.css'

const root=createRoot(document.getElementById('root')!)
root.render(<div className="boot"><img src="./foldly.svg" alt=""/>Foldly</div>)
async function start(){
 void initAnalytics()
 await readyFonts()
 await bootstrap()
 root.render(<App/>)
}
void start()
