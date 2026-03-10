import { registerRootComponent } from 'expo';
import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App)
// and on web it calls AppRegistry.runApplication which mounts React into #root.
registerRootComponent(App);
