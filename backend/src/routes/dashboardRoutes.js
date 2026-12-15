import { dashboard } from '../controllers/dashboardController.js';

export default function dashboardRoutes(api) {
  api.get('/dashboard', dashboard);
}
