using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nomina_back_end.DTOs;
using Nomina_back_end.Services;

namespace Nomina_back_end.Controllers;

[ApiController]
[Route("api/mi-cuenta")]
[Authorize]
public class MiCuentaController : ControllerBase
{
    private readonly UsuarioService _service;

    public MiCuentaController(UsuarioService service)
    {
        _service = service;
    }

    private string UsuarioActualId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    [HttpGet]
    public async Task<ActionResult<MiCuentaDto>> Obtener()
    {
        var (r, cuenta) = await _service.ObtenerMiCuenta(UsuarioActualId);
        return r.Ok ? Ok(cuenta) : StatusCode(r.Status, new { mensaje = r.Error });
    }

    // Solo teléfono y correo de contacto: el DTO no tiene más campos
    [HttpPut]
    public async Task<ActionResult<MiCuentaDto>> Actualizar(MiCuentaActualizarDto dto)
    {
        var r = await _service.ActualizarMiCuenta(UsuarioActualId, dto);
        if (!r.Ok) return StatusCode(r.Status, new { mensaje = r.Error });

        var (_, cuenta) = await _service.ObtenerMiCuenta(UsuarioActualId);
        return Ok(cuenta);
    }
}