
using System.Globalization;
using Nomina_back_end.DTOs;
using Nomina_back_end.Entities;
using Nomina_back_end.Repositories;

namespace Nomina_back_end.Services;

public class FeriadoService
{
    private readonly FeriadoRepository _repo;

    public FeriadoService(FeriadoRepository repo)
    {
        _repo = repo;
    }

    public Task<List<Feriado>> ObtenerTodos()
    {
        return _repo.ObtenerTodos();
    }

    public Task<Feriado?> ObtenerPorId(string id)
    {
        return _repo.ObtenerPorId(id);
    }

    // Genera el calendario de feriados de un año específico.
    public async Task<List<FeriadoCalendarioDto>> ObtenerCalendario(int anio)
    {
        if (anio < 1900 || anio > 2100)
            throw new ArgumentOutOfRangeException(nameof(anio));

        var feriados = await _repo.ObtenerTodos();

        var calendario = new List<FeriadoCalendarioDto>();

        foreach (var feriado in feriados)
        {
            if (!feriado.Activo)
                continue;

            DateTime? fecha = null;

            switch (feriado.ReglaFecha)
            {
                case ReglaFechaFeriado.Fija:

                    if (feriado.Dia.HasValue && feriado.Mes.HasValue)
                    {
                        int diasMes = DateTime.DaysInMonth(
                            anio,
                            feriado.Mes.Value
                        );

                        if (feriado.Dia.Value <= diasMes)
                        {
                            fecha = new DateTime(
                                anio,
                                feriado.Mes.Value,
                                feriado.Dia.Value
                            );
                        }
                    }

                    break;

                case ReglaFechaFeriado.JuevesSanto:

                    fecha = CalcularDomingoPascua(anio).AddDays(-3);

                    break;

                case ReglaFechaFeriado.ViernesSanto:

                    fecha = CalcularDomingoPascua(anio).AddDays(-2);

                    break;

                case ReglaFechaFeriado.Especifica:

                    if (feriado.Tipo == TipoFeriado.Extraordinario &&
                        feriado.AnioVigencia == anio &&
                        DateTime.TryParseExact(
                            feriado.FechaEspecifica,
                            "yyyy-MM-dd",
                            CultureInfo.InvariantCulture,
                            DateTimeStyles.None,
                            out var fechaEspecifica))
                    {
                        fecha = fechaEspecifica;
                    }

                    break;
            }

            if (!fecha.HasValue)
                continue;

            calendario.Add(new FeriadoCalendarioDto
            {
                FeriadoId = feriado.Id ?? string.Empty,
                Nombre = feriado.Nombre,
                Fecha = fecha.Value.ToString(
                    "yyyy-MM-dd",
                    CultureInfo.InvariantCulture
                ),
                PagoObligatorio = feriado.PagoObligatorio,
                Tipo = feriado.Tipo.ToString()
            });
        }

        return calendario
            .OrderBy(f => f.Fecha)
            .ToList();
    }

    // Calcula el Domingo de Pascua utilizando el calendario gregoriano.
    private static DateTime CalcularDomingoPascua(int anio)
    {
        int a = anio % 19;
        int b = anio / 100;
        int c = anio % 100;
        int d = b / 4;
        int e = b % 4;
        int f = (b + 8) / 25;
        int g = (b - f + 1) / 3;
        int h = (19 * a + b - d - g + 15) % 30;
        int i = c / 4;
        int k = c % 4;
        int l = (32 + 2 * e + 2 * i - h - k) % 7;
        int m = (a + 11 * h + 22 * l) / 451;

        int mes = (h + l - 7 * m + 114) / 31;
        int dia = ((h + l - 7 * m + 114) % 31) + 1;

        return new DateTime(anio, mes, dia);
    }

    public async Task<(bool ok, string? error)> Crear(Feriado feriado)
    {
        feriado.Nombre = feriado.Nombre.Trim();

        var error = await Validar(feriado, null);

        if (error != null)
            return (false, error);

        await _repo.Crear(feriado);

        return (true, null);
    }

    public async Task<(bool ok, string? error)> Actualizar(
        string id,
        Feriado feriado)
    {
        var existente = await _repo.ObtenerPorId(id);

        if (existente == null)
            return (false, "Feriado no encontrado.");

        feriado.Id = id;
        feriado.Nombre = feriado.Nombre.Trim();

        var error = await Validar(feriado, id);

        if (error != null)
            return (false, error);

        await _repo.Actualizar(feriado);

        return (true, null);
    }

    private async Task<string?> Validar(
        Feriado feriado,
        string? idActual)
    {
        if (string.IsNullOrWhiteSpace(feriado.Nombre))
            return "El nombre del feriado es obligatorio.";

        if (!Enum.IsDefined(typeof(TipoFeriado), feriado.Tipo))
            return "El tipo de feriado no es válido.";

        if (!Enum.IsDefined(typeof(ReglaFechaFeriado), feriado.ReglaFecha))
            return "La regla de fecha no es válida.";

        if (feriado.Tipo == TipoFeriado.Oficial)
        {
            if (feriado.ReglaFecha == ReglaFechaFeriado.Especifica)
                return "Un feriado oficial debe tener una regla recurrente.";

            feriado.FechaEspecifica = null;
            feriado.AnioVigencia = null;

            if (feriado.ReglaFecha == ReglaFechaFeriado.Fija)
            {
                if (!feriado.Dia.HasValue || !feriado.Mes.HasValue)
                    return "Los feriados fijos requieren día y mes.";

                if (feriado.Mes < 1 || feriado.Mes > 12)
                    return "El mes del feriado no es válido.";

                if (feriado.Dia < 1 || feriado.Dia > 31)
                    return "El día del feriado no es válido.";

                if (feriado.Dia > DateTime.DaysInMonth(
                    2024,
                    feriado.Mes.Value))
                {
                    return "El día no existe en el mes indicado.";
                }
            }
            else
            {
                feriado.Dia = null;
                feriado.Mes = null;
            }
        }
        else
        {
            if (feriado.ReglaFecha != ReglaFechaFeriado.Especifica)
                return "Un feriado extraordinario debe tener una fecha específica.";

            if (string.IsNullOrWhiteSpace(feriado.FechaEspecifica) ||
                !DateTime.TryParseExact(
                    feriado.FechaEspecifica,
                    "yyyy-MM-dd",
                    CultureInfo.InvariantCulture,
                    DateTimeStyles.None,
                    out var fecha))
            {
                return "La fecha del feriado extraordinario no es válida.";
            }

            if (!feriado.AnioVigencia.HasValue ||
                feriado.AnioVigencia.Value != fecha.Year)
            {
                return "El año de vigencia debe coincidir con el año de la fecha.";
            }

            feriado.Dia = null;
            feriado.Mes = null;
        }

        var feriados = await _repo.ObtenerTodos();

        foreach (var existente in feriados)
        {
            if (existente.Id == idActual)
                continue;

            if (string.Equals(
                existente.Nombre,
                feriado.Nombre,
                StringComparison.OrdinalIgnoreCase))
            {
                return "Ya existe un feriado con ese nombre.";
            }

            if (feriado.Tipo == TipoFeriado.Oficial &&
                existente.Tipo == TipoFeriado.Oficial &&
                feriado.ReglaFecha == existente.ReglaFecha &&
                feriado.Dia == existente.Dia &&
                feriado.Mes == existente.Mes)
            {
                return "Ya existe un feriado oficial con esa regla de fecha.";
            }

            if (feriado.Tipo == TipoFeriado.Extraordinario &&
                existente.Tipo == TipoFeriado.Extraordinario &&
                feriado.FechaEspecifica == existente.FechaEspecifica)
            {
                return "Ya existe un feriado extraordinario en esa fecha.";
            }
        }

        return null;
    }
}
