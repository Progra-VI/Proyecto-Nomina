using System.ComponentModel.DataAnnotations;

namespace Nomina_back_end.DTOs;

public class ClasificarGocePermisoDto
{
    [Required]
    public bool? ConGoce { get; set; }
}