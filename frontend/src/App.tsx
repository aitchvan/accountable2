import { QueryClientProvider } from '@tanstack/react-query'
import { Outlet, createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { createQueryClient } from './api/queries'
import { AuthGate } from './features/auth/AuthGate'
import { Frame } from './components/Frame'
import { Messages } from './components/Messages'
import { NotFound } from './components/NotFound'
import { RecordFormsProvider } from './components/RecordForms'
import { ContactPage } from './features/contacts/ContactPage'
import { ContactsPage } from './features/contacts/ContactsPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { DealPage } from './features/deals/DealPage'
import { DealsPage } from './features/deals/DealsPage'
import { OrganizationPage } from './features/organizations/OrganizationPage'
import { OrganizationsPage } from './features/organizations/OrganizationsPage'
import { PipelinePage } from './features/pipeline/PipelinePage'

const router = createBrowserRouter([
  {
    element: (
      <RecordFormsProvider>
        <Outlet />
      </RecordFormsProvider>
    ),
    children: [
      {
        element: <Frame />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/organizations', element: <OrganizationsPage /> },
          { path: '/organizations/:id', element: <OrganizationPage /> },
          { path: '/contacts', element: <ContactsPage /> },
          { path: '/contacts/:id', element: <ContactPage /> },
          { path: '/deals', element: <DealsPage /> },
          { path: '/deals/:id', element: <DealPage /> },
          { path: '/pipeline', element: <PipelinePage /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
])

const client = createQueryClient()

export const App = () => (
  <QueryClientProvider client={client}>
    <AuthGate>
      <RouterProvider router={router} />
    </AuthGate>
    <Messages />
  </QueryClientProvider>
)
