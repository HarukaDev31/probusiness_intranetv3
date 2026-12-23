import { BaseService } from '../base/BaseService'
import type { CubicajeDefinirResponse, CubicajePendientesResponse } from '~/types/cargaconsolidada/cubicaje'

export class CubicajeService extends BaseService {
  private static baseUrl = 'api/carga-consolidada/contenedor'

  static async pendientes(): Promise<CubicajePendientesResponse> {
    return await this.apiCall<CubicajePendientesResponse>(`${this.baseUrl}/cubicaje-pendientes`, {
      method: 'GET',
    })
  }

  static async definir(id: number, tipoContenedor: string): Promise<CubicajeDefinirResponse> {
    return await this.apiCall<CubicajeDefinirResponse>(`${this.baseUrl}/${id}/cubicaje`, {
      method: 'POST',
      body: { tipo_contenedor: tipoContenedor },
    })
  }
}
