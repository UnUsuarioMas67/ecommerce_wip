import { Route as DashboardRoute } from '@/routes/dashboard';
import { useMatchRoute } from '@tanstack/react-router';

type Props = {
  text?: string;
};

function Title({ text }: Props) {
  const dashboardPath = DashboardRoute.fullPath
  const matchRoute = useMatchRoute()
  const siteTitle = matchRoute({ to: dashboardPath, fuzzy: true }) ? 'Dashboard | HardwareStudio' : 'HardwareStudio'

  const title = text ? `${text} | ${siteTitle}` : siteTitle;

  return <title>{title}</title>;
}

export default Title;
