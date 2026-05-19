// /*
//  * Copyright 2025 The Kubernetes Authors
//  *
//  * Licensed under the Apache License, Version 2.0 (the "License");
//  * you may not use this file except in compliance with the License.
//  * You may obtain a copy of the License at
//  *
//  * http://www.apache.org/licenses/LICENSE-2.0
//  *
//  * Unless required by applicable law or agreed to in writing, software
//  * distributed under the License is distributed on an "AS IS" BASIS,
//  * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
//  * See the License for the specific language governing permissions and
//  * limitations under the License.
//  */

// import { registerRoute, registerSidebarEntry } from '@kinvolk/headlamp-plugin/lib';
// import { KmeshDashboard } from './dashboard/dashboard';
// // Register a top-level sidebar entry so users can open the dashboard from the main navigation.
// registerSidebarEntry({
//   parent: null,
//   name: 'kmesh-dashboard',
//   label: 'Kmesh Dashboard',
//   url: '/kmesh-dashboard',
//   icon: 'mdi:view-dashboard-outline',
// });

// // Register the route that renders the dashboard when the sidebar entry is selected.
// registerRoute({
//   path: '/kmesh-dashboard',
//   sidebar: 'kmesh-dashboard',
//   name: 'kmesh-dashboard',
//   exact: true,
//   component: KmeshDashboard,
// });

import { registerRoute, registerSidebarEntry } from '@kinvolk/headlamp-plugin/lib';
import { KmeshDashboard } from './dashboard/dashboard';

registerSidebarEntry({
  parent: null,
  name: 'kmesh-dashboard',
  label: 'Kmesh Dashboard',
  url: '/kmesh-dashboard',
  icon: 'mdi:view-dashboard-outline',
});

registerRoute({
  path: '/kmesh-dashboard',
  sidebar: 'kmesh-dashboard',
  name: 'kmesh-dashboard',
  exact: true,
  component: KmeshDashboard,
});
