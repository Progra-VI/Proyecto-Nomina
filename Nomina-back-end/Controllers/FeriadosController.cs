
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nomina_back_end.DTOs;
using Nomina_back_end.Entities;
using Nomina_back_end.Services;

namespace Nomina_back_end.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class FeriadosController : ControllerBase
{
    private readonly FeriadoService _service;

    public FeriadosController(FeriadoService service)
    {
        _service = service;
        
    }

    [HttpGet]
    public async Task<ActionResult<List<FeriadoDto>>> Listar()
    {
        var feriados = await _service.ObtenerTodos();

        return Ok(feriados.Select(ADto).ToList());
    }

    [HttpGet("calendario/{anio:int}")]
    public async Task<ActionResult<List<FeriadoCalendarioDto>>> ObtenerCalendario(int anio)
    {
        if (anio < 1900 || anio > 2100)
            return BadRequest(new { mensaje = "El año solicitado no es válido." });

        var calendario = await _service.ObtenerCalendario(anio);

        return Ok(calendario);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<FeriadoDto>> ObtenerPorId(string id)
    {
        var feriado = await _service.ObtenerPorId(id);

        if (feriado == null)
            return NotFound(new { mensaje = "Feriado no encontrado." });

        return Ok(ADto(feriado));
    }

    [HttpPost]
    [Authorize(Roles = Roles.RRHH)]
    public async Task<ActionResult<FeriadoDto>> Crear(FeriadoDto dto)
    {
        var feriado = AEntidad(dto);

        var (ok, error) = await _service.Crear(feriado);

        if (!ok)
            return BadRequest(new { mensaje = error });

        return CreatedAtAction(
            nameof(ObtenerPorId),
            new { id = feriado.Id },
            ADto(feriado)
        );
    }

    [HttpPut("{id}")]
    [Authorize(Roles = Roles.RRHH)]
    public async Task<IActionResult> Actualizar(string id, FeriadoDto dto)
    {
        var (ok, error) = await _service.Actualizar(id, AEntidad(dto));

        if (!ok)
        {
            return error == "Feriado no encontrado."
                ? NotFound(new { mensaje = error })
                : BadRequest(new { mensaje = error });
        }

        return NoContent();
    }

    private static Feriado AEntidad(FeriadoDto dto)
    {
        return new Feriado
        {
            Nombre = dto.Nombre,
            Tipo = dto.Tipo,
            ReglaFecha = dto.ReglaFecha,
            Dia = dto.Dia,
            Mes = dto.Mes,
            FechaEspecifica = dto.FechaEspecifica,
            AnioVigencia = dto.AnioVigencia,
            PagoObligatorio = dto.PagoObligatorio,
            Activo = dto.Activo
        };
    }

    private static FeriadoDto ADto(Feriado feriado)
    {
        return new FeriadoDto
        {
            Id = feriado.Id,
            Nombre = feriado.Nombre,
            Tipo = feriado.Tipo,
            ReglaFecha = feriado.ReglaFecha,
            Dia = feriado.Dia,
            Mes = feriado.Mes,
            FechaEspecifica = feriado.FechaEspecifica,
            AnioVigencia = feriado.AnioVigencia,
            PagoObligatorio = feriado.PagoObligatorio,
            Activo = feriado.Activo
        };
    }
}
