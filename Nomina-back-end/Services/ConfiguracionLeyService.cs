using Nomina_back_end.DTOs;
using Nomina_back_end.Entities;
using Nomina_back_end.Repositories;

namespace Nomina_back_end.Services;

public class ConfiguracionLeyService
{
    private readonly ConfiguracionLeyRepository _repo;

    public ConfiguracionLeyService(ConfiguracionLeyRepository repo)
    {
        _repo = repo;
    }

    public async Task<ConfiguracionLeyDto> Obtener()
    {
        var c = await _repo.Obtener();
        return new ConfiguracionLeyDto
        {
            CargasSociales = c?.CargasSociales
                .Select(x => new CargaSocialDto { Nombre = x.Nombre, Porcentaje = x.Porcentaje }).ToList() ?? new(),
            TramosRenta = c?.TramosRenta
                .Select(x => new TramoRentaDto { Desde = x.Desde, Hasta = x.Hasta, Porcentaje = x.Porcentaje }).ToList() ?? new(),
            PreavisoTramos = c?.PreavisoTramos
                .Select(x => new TramoDiasDto { MesesDesde = x.MesesDesde, MesesHasta = x.MesesHasta, Dias = x.Dias }).ToList() ?? new(),
            CesantiaMenorUnAnio = c?.CesantiaMenorUnAnio
                .Select(x => new TramoDiasDto { MesesDesde = x.MesesDesde, MesesHasta = x.MesesHasta, Dias = x.Dias }).ToList() ?? new(),
            CesantiaPorAnio = c?.CesantiaPorAnio.OrderBy(x => x.Anios)
                .Select(x => new DiasCesantiaAnioDto { Anios = x.Anios, DiasPorAnio = x.DiasPorAnio }).ToList() ?? new()
        };
    }

    public async Task<Resultado> Guardar(string usuarioId, ConfiguracionLeyDto dto)
    {
        if (dto.CargasSociales == null || dto.CargasSociales.Count == 0)
            return Resultado.Fallo("Debe registrar al menos una carga social.");

        if (dto.CargasSociales.Any(c =>
            string.IsNullOrWhiteSpace(c.Nombre) ||
            c.Porcentaje < 0 ||
            c.Porcentaje > 100))
        {
            return Resultado.Fallo(
                "Las cargas sociales deben tener un nombre y un porcentaje entre 0 y 100.");
        }

        var nombres = dto.CargasSociales
            .Select(c => c.Nombre.Trim().ToLowerInvariant())
            .ToList();

        if (nombres.Distinct().Count() != nombres.Count)
            return Resultado.Fallo("Hay cargas sociales con el mismo nombre.");

        if (dto.TramosRenta == null || dto.TramosRenta.Count == 0)
            return Resultado.Fallo("Debe registrar al menos un tramo de renta.");

        if (dto.TramosRenta.Any(t =>
            t.Desde < 0 ||
            (t.Hasta != null && t.Hasta <= t.Desde) ||
            t.Porcentaje < 0 ||
            t.Porcentaje > 100))
        {
            return Resultado.Fallo(
                "Los tramos de renta contienen límites o porcentajes inválidos.");
        }    

        var tramos = dto.TramosRenta.OrderBy(t => t.Desde).ToList();

        if (tramos.Count > 0)
        {
            if (tramos[0].Desde != 0)
                return Resultado.Fallo("El primer tramo de renta debe iniciar en 0.");

            for (var i = 0; i < tramos.Count; i++)
            {
                var esUltimo = i == tramos.Count - 1;

                if (esUltimo)
                {
                    if (tramos[i].Hasta != null)
                        return Resultado.Fallo("El último tramo no debe tener límite superior (hasta vacío).");
                }
                else
                {
                    if (tramos[i].Hasta == null || tramos[i].Hasta <= tramos[i].Desde)
                        return Resultado.Fallo("Cada tramo (menos el último) necesita un 'hasta' mayor que su 'desde'.");

                    if (tramos[i + 1].Desde != tramos[i].Hasta)
                        return Resultado.Fallo("Los tramos deben ser continuos: el 'desde' de uno es el 'hasta' del anterior.");
                }
            }
        }

        // NUEVO: preaviso y cesantía
        var preaviso = dto.PreavisoTramos.OrderBy(t => t.MesesDesde).ToList();
        var cesantiaMenor = dto.CesantiaMenorUnAnio.OrderBy(t => t.MesesDesde).ToList();

        var errorTramos = ValidarTramosMeses(preaviso, "preaviso") ?? ValidarTramosMeses(cesantiaMenor, "cesantía");
        if (errorTramos != null) return Resultado.Fallo(errorTramos);

       if (dto.CesantiaPorAnio == null || dto.CesantiaPorAnio.Count == 0)
            return Resultado.Fallo("Debe registrar al menos un año de cesantía.");

        if (dto.CesantiaPorAnio.Any(x =>
            x.Anios < 1 ||
            x.DiasPorAnio < 0))
        {
            return Resultado.Fallo(
                "La tabla de cesantía contiene años o días inválidos.");
        }

        if (dto.CesantiaPorAnio.Select(x => x.Anios).Distinct().Count()
            != dto.CesantiaPorAnio.Count)
        {
            return Resultado.Fallo("Hay años repetidos en la tabla de cesantía.");
        }

        var aniosOrdenados = dto.CesantiaPorAnio
            .Select(x => x.Anios)
            .OrderBy(x => x)
            .ToList();

        if (aniosOrdenados[0] != 1)
            return Resultado.Fallo("La tabla de cesantía debe iniciar en el año 1.");

        for (var i = 1; i < aniosOrdenados.Count; i++)
        {
            if (aniosOrdenados[i] != aniosOrdenados[i - 1] + 1)
                return Resultado.Fallo("La tabla de cesantía no debe tener años faltantes.");
        }

        await _repo.Guardar(new ConfiguracionLey
        {
            CargasSociales = dto.CargasSociales
                .Select(c => new CargaSocial { Nombre = c.Nombre.Trim(), Porcentaje = c.Porcentaje }).ToList(),
            TramosRenta = tramos
                .Select(t => new TramoRenta { Desde = t.Desde, Hasta = t.Hasta, Porcentaje = t.Porcentaje }).ToList(),
            PreavisoTramos = preaviso
                .Select(t => new TramoDias { MesesDesde = t.MesesDesde, MesesHasta = t.MesesHasta, Dias = t.Dias }).ToList(),
            CesantiaMenorUnAnio = cesantiaMenor
                .Select(t => new TramoDias { MesesDesde = t.MesesDesde, MesesHasta = t.MesesHasta, Dias = t.Dias }).ToList(),
            CesantiaPorAnio = dto.CesantiaPorAnio.OrderBy(x => x.Anios)
                .Select(x => new DiasCesantiaAnio { Anios = x.Anios, DiasPorAnio = x.DiasPorAnio }).ToList(),
            FechaActualizacion = DateTime.UtcNow,
            ActualizadoPorId = usuarioId
        });

        return Resultado.Exito();
    }

   private static string? ValidarTramosMeses(List<TramoDiasDto> tramos, string nombre)
    {
        if (tramos == null || tramos.Count == 0)
            return $"Debe registrar al menos un tramo de {nombre}.";

        tramos = tramos.OrderBy(t => t.MesesDesde).ToList();

        if (tramos.Any(t =>
            t.MesesDesde < 0 ||
            (t.MesesHasta != null && t.MesesHasta <= t.MesesDesde) ||
            t.Dias < 0))
        {
            return $"La tabla de {nombre} contiene valores inválidos.";
        }

        for (var i = 0; i < tramos.Count - 1; i++)
        {
            if (tramos[i].MesesHasta == null ||
                tramos[i].MesesHasta != tramos[i + 1].MesesDesde)
            {
                return $"Los tramos de {nombre} deben ser continuos y no superponerse.";
            }
        }

        return null;
    }
}