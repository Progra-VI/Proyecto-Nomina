
using MongoDB.Bson;
using MongoDB.Driver;
using Nomina_back_end.Entities;

namespace Nomina_back_end.Repositories;

public class FeriadoRepository
{
    private readonly IMongoCollection<Feriado> _col;

    public FeriadoRepository(IMongoDatabase db)
    {
        _col = db.GetCollection<Feriado>("feriados");
    }

    public async Task<List<Feriado>> ObtenerTodos()
    {
        return await _col.Find(f => true)
            .SortBy(f => f.Nombre)
            .ToListAsync();
    }

    public async Task<Feriado?> ObtenerPorId(string id)
    {
        if (!ObjectId.TryParse(id, out _))
            return null;

        return await _col.Find(f => f.Id == id)
            .FirstOrDefaultAsync();
    }

    public async Task<Feriado?> ObtenerPorNombre(string nombre)
    {
        return await _col.Find(f =>
            f.Nombre.ToLower() == nombre.ToLower())
            .FirstOrDefaultAsync();
    }

    public async Task Crear(Feriado feriado)
    {
        feriado.Id = null;
        await _col.InsertOneAsync(feriado);
    }

    public async Task<bool> Actualizar(Feriado feriado)
    {
        var update = Builders<Feriado>.Update
            .Set(f => f.Nombre, feriado.Nombre)
            .Set(f => f.Tipo, feriado.Tipo)
            .Set(f => f.ReglaFecha, feriado.ReglaFecha)
            .Set(f => f.Dia, feriado.Dia)
            .Set(f => f.Mes, feriado.Mes)
            .Set(f => f.FechaEspecifica, feriado.FechaEspecifica)
            .Set(f => f.AnioVigencia, feriado.AnioVigencia)
            .Set(f => f.PagoObligatorio, feriado.PagoObligatorio)
            .Set(f => f.Activo, feriado.Activo);

        var resultado = await _col.UpdateOneAsync(
            f => f.Id == feriado.Id,
            update
        );

        return resultado.MatchedCount > 0;
    }
}
