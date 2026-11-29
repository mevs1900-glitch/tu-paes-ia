import { Route, Switch, Redirect } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { QuizProvider } from "./contexts/QuizContext";
import Inicio from "./pages/Inicio";
import Panel from "./pages/Panel";
import Practicar from "./pages/Practicar";
import Quiz from "./pages/Quiz";
import Resultado from "./pages/Resultado";
import NotFound from "./pages/NotFound";
import Pendiente from "./pages/Pendiente";
import Admin from "./pages/Admin";
import AdminAlumno from "./pages/AdminAlumno";

export default function App() {
  return (
    <ErrorBoundary>
      <QuizProvider>
        <Switch>
          <Route path="/" component={Inicio} />
          <Route path="/panel" component={Panel} />
          <Route path="/practicar/:id">{(params) => <Practicar id={params.id} />}</Route>
          <Route path="/quiz" component={Quiz} />
          <Route path="/resultado" component={Resultado} />
          <Route path="/pendiente" component={Pendiente} />
          <Route path="/admin" component={Admin} />
          <Route path="/admin/alumno/:email">{(p) => <AdminAlumno email={decodeURIComponent(p.email)} />}</Route>
          {/* Rutas antiguas */}
          <Route path="/login"><Redirect to="/" /></Route>
          <Route path="/home"><Redirect to="/panel" /></Route>
          <Route component={NotFound} />
        </Switch>
      </QuizProvider>
    </ErrorBoundary>
  );
}
