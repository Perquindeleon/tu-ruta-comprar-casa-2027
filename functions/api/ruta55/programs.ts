import {
  handleRuta55ProgramsGet,
  type Ruta55Env,
} from '../../lib/ruta55/programsHandler';

export const onRequestGet: PagesFunction<Ruta55Env> = async (context) =>
  handleRuta55ProgramsGet(context.request, context.env);
