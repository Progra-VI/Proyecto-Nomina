using System.ComponentModel.DataAnnotations;

namespace Nomina_back_end.DTOs;

public class MiCuentaActualizarDto
{
    [RegularExpression(@"^\+?[0-9][0-9\s\-]{6,18}[0-9]$", ErrorMessage = "Teléfono inválido.")]
    public string? Telefono { get; set; }

    [EmailAddress(ErrorMessage = "Correo de contacto inválido."), StringLength(150)]
    public string? CorreoContacto { get; set; }
}

public class MiCuentaDto
{
    public string? Id { get; set; }
    public string Identificacion { get; set; } = string.Empty;
    public string Nombre { get; set; } = string.Empty;

    // Correo con el que inicia sesión (solo lo cambia RR.HH.)
    public string Correo { get; set; } = string.Empty;

    // Editables por el empleado
    public string? CorreoContacto { get; set; }
    public string? Telefono { get; set; }

    // Solo lectura
    public string Rol { get; set; } = string.Empty;
    public string Departamento { get; set; } = string.Empty;
    public string Puesto { get; set; } = string.Empty;
    public string? JefaturaDirecta { get; set; }
    public DateTime FechaIngreso { get; set; }
    public string TipoJornada { get; set; } = string.Empty;
    public HorarioDto Horario { get; set; } = new();
    public string? FotoUrl { get; set; }
    public bool DebeCambiarPassword { get; set; }
}