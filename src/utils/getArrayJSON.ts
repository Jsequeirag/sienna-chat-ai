import { AppError } from "../shared/errors/AppError";

export const getArrayJSON = (texto: string): unknown[] => {
  try {
    const inicio = texto.indexOf("[");
    const cierre = texto.lastIndexOf("]");
    if (inicio === -1 || cierre === -1 || cierre < inicio) {
      throw new AppError(
        "No se encontró un array válido en la respuesta",
        422,
        "INVALID_JSON_RESPONSE"
      );
    }
    const jsonArrayTexto = texto.slice(inicio, cierre + 1);
    return JSON.parse(jsonArrayTexto) as unknown[];
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Error al extraer el array JSON de la respuesta",
      422,
      "INVALID_JSON_RESPONSE"
    );
  }
};
