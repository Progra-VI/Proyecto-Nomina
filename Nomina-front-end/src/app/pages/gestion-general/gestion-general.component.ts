import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { UsuarioService } from '../../core/services/usuario.service';
import { UsuarioRespuesta } from '../../core/models/usuario.model';
import { CatalogoService, TipoCatalogoApi } from '../../core/services/catalogo.service';
import { BotonDashboardComponent } from '../../shared/components/boton-dashboard/boton-dashboard.component';
import { infoParametro, ParametroInfo, PARAMETROS_INFO } from '../../core/models/parametros-info';
@Component({
  selector: 'app-gestion-general',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, BotonDashboardComponent],
  templateUrl: './gestion-general.component.html',
  styleUrls: ['./gestion-general.component.css']
})

export class GestionGeneralComponent implements OnInit {
  seccionActiva: 'usuarios' | 'empleados' | 'catalogos' = 'usuarios';
  catalogoActivo: TipoCatalogoApi | 'configuracion-ley' = 'departamentos';

  mostrarModalUsuario: boolean = false;
  mostrarModalEmpleado: boolean = false;
  mostrarModalCatalogo: boolean = false;

  usuarios: any[] = [];
  empleados: any[] = [];
  catalogos: any[] = [];
  departamentos: any[] = [];
  configuracionLey: any = null;
  cargandoConfiguracionLey = false;
  guardandoConfiguracionLey = false;

  configuracionLeyForm!: FormGroup;
tiposCatalogoFiltro: { key: TipoCatalogoApi; label: string }[] = [
  { key: 'departamentos', label: 'Departamentos' },
  { key: 'tipos-permiso', label: 'Tipos de permiso' },
  { key: 'tipos-hora-extra', label: 'Tipos de horas extra' },
  { key: 'motivos-liquidacion', label: 'Motivos de liquidación' },
  { key: 'feriados', label: 'Feriados' },
  { key: 'parametros', label: 'Parámetros' }
];  jefaturas: UsuarioRespuesta[] = [];

  editandoCatalogoId: string | null = null;
  editandoTipoKey: TipoCatalogoApi | null = null;
  editandoUsuarioId: string | null = null;

  usuarioForm!: FormGroup;
  empleadoForm!: FormGroup;
  catalogoForm!: FormGroup;

  constructor(
    private usuarioService: UsuarioService,
    private catalogoService: CatalogoService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.inicializarFormularios();
    this.cargarDepartamentos();
    this.cargarUsuarios();
    this.cargarJefaturas();
  }

  inicializarFormularios(): void {
    this.usuarioForm = this.fb.group({
      identificacion: ['', Validators.required],
      nombre: ['', Validators.required],
      correo: ['', [Validators.required, Validators.email]],
      rol: ['Empleado', Validators.required],
      departamentoId: ['', Validators.required],
      puesto: ['', Validators.required],
      jefaturaDirectaId: [null],
      fechaIngreso: ['', Validators.required],
      salarioBase: [0, [Validators.required, Validators.min(0.01)]],
      tipoJornada: ['Diurna', Validators.required],
      fotoUrl: [''],
      password: [''],
      horario: this.fb.group({
        horaEntrada: ['08:00', Validators.required],
        horaSalida: ['17:00', Validators.required],
        diasLaborales: [[1, 2, 3, 4, 5], Validators.required]
      })
    });

    this.empleadoForm = this.fb.group({
      usuarioId: ['', Validators.required],
      numeroExpediente: ['', Validators.required],
      tipoContrato: ['Indefinido', Validators.required],
      cuentaBancaria: ['', Validators.required]
    });

    this.catalogoForm = this.fb.group({
      tipoCatalogo: ['departamentos', Validators.required],
      nombre: ['', Validators.required],
      descripcion: [''],

      // Feriados
      tipo: ['Oficial'],
      reglaFecha: ['Fija'],
      dia: [null],
      mes: [null],
      fechaEspecifica: [''],
      anioVigencia: [null],
      pagoObligatorio: [false],
      activo: [true],

      // Otros catálogos
      fecha: [''],
      recargo: [1.5],
      pagaPreaviso: [false],
      pagaCesantia: [false],
      clave: [''],
      valor: ['']
    });

    this.configuracionLeyForm = this.fb.group({
      cargasSociales: this.fb.array([]),
      tramosRenta: this.fb.array([]),
      preavisoTramos: this.fb.array([]),
      cesantiaMenorUnAnio: this.fb.array([]),
      cesantiaPorAnio: this.fb.array([])
    });

    // Validación dinámica de la jefatura directa según el rol.
    const rolControl = this.usuarioForm.get('rol');
    const jefaturaControl = this.usuarioForm.get('jefaturaDirectaId');

    const actualizarValidacionJefatura = (rol: string) => {
      if (rol === 'Empleado') {
        jefaturaControl?.setValidators([Validators.required]);
      } else {
        jefaturaControl?.clearValidators();
      }

      jefaturaControl?.updateValueAndValidity();
    };

    // Aplicar validación inicial.
    actualizarValidacionJefatura(rolControl?.value);

    // Actualizar cuando cambie el rol.
    rolControl?.valueChanges.subscribe(rol => {
      actualizarValidacionJefatura(rol);
    });
  }

  get cargasSociales(): FormArray {
  return this.configuracionLeyForm.get('cargasSociales') as FormArray;
  }

  get tramosRenta(): FormArray {
    return this.configuracionLeyForm.get('tramosRenta') as FormArray;
  }

  get preavisoTramos(): FormArray {
    return this.configuracionLeyForm.get('preavisoTramos') as FormArray;
  }

  get cesantiaMenorUnAnio(): FormArray {
    return this.configuracionLeyForm.get('cesantiaMenorUnAnio') as FormArray;
  }

  get cesantiaPorAnio(): FormArray {
    return this.configuracionLeyForm.get('cesantiaPorAnio') as FormArray;
  }

  agregarCargaSocial(): void {
  this.cargasSociales.push(this.fb.group({
    nombre: ['', Validators.required],
    porcentaje: [0, [Validators.required, Validators.min(0)]]
  }));
  }

  agregarTramoRenta(): void {
    this.tramosRenta.push(this.fb.group({
      desde: [0, [Validators.required, Validators.min(0)]],
      hasta: [null],
      porcentaje: [0, [Validators.required, Validators.min(0), Validators.max(100)]]
    }));
  }

  agregarPreaviso(): void {
    this.preavisoTramos.push(this.fb.group({
      mesesDesde: [0, [Validators.required, Validators.min(0)]],
      mesesHasta: [null],
      dias: [0, [Validators.required, Validators.min(0)]]
    }));
  }

  agregarCesantiaMenorAnio(): void {
    this.cesantiaMenorUnAnio.push(this.fb.group({
      mesesDesde: [0, [Validators.required, Validators.min(0)]],
      mesesHasta: [null],
      dias: [0, [Validators.required, Validators.min(0)]]
    }));
  }

  agregarCesantiaPorAnio(): void {
    this.cesantiaPorAnio.push(this.fb.group({
      anios: [1, [Validators.required, Validators.min(1)]],
      diasPorAnio: [0, [Validators.required, Validators.min(0)]]
    }));
  }

  eliminarFila(lista: FormArray, indice: number): void {
  lista.removeAt(indice);
  }

  cargarConfiguracionLey(): void {
    this.cargandoConfiguracionLey = true;

    this.catalogoService.obtenerConfiguracionLey().subscribe({
      next: (res: any) => {
        const config = res?.resultado ?? res?.data ?? res;

        const obtener = (obj: any, campo: string) =>
          obj?.[campo] ?? obj?.[campo.charAt(0).toUpperCase() + campo.slice(1)];

        this.configuracionLeyForm.setControl(
          'cargasSociales',
          this.fb.array((obtener(config, 'cargasSociales') ?? []).map((x: any) =>
            this.fb.group({
              nombre: [obtener(x, 'nombre'), Validators.required],
              porcentaje: [obtener(x, 'porcentaje'), [Validators.required, Validators.min(0)]]
            })
          ))
        );

        this.configuracionLeyForm.setControl(
          'tramosRenta',
          this.fb.array((obtener(config, 'tramosRenta') ?? []).map((x: any) =>
            this.fb.group({
              desde: [obtener(x, 'desde'), Validators.required],
              hasta: [obtener(x, 'hasta')],
              porcentaje: [obtener(x, 'porcentaje'), [Validators.required, Validators.min(0), Validators.max(100)]]
            })
          ))
        );

        this.configuracionLeyForm.setControl(
          'preavisoTramos',
          this.fb.array((obtener(config, 'preavisoTramos') ?? []).map((x: any) =>
            this.fb.group({
              mesesDesde: [obtener(x, 'mesesDesde'), Validators.required],
              mesesHasta: [obtener(x, 'mesesHasta')],
              dias: [obtener(x, 'dias'), [Validators.required, Validators.min(0)]]
            })
          ))
        );

        this.configuracionLeyForm.setControl(
          'cesantiaMenorUnAnio',
          this.fb.array((obtener(config, 'cesantiaMenorUnAnio') ?? []).map((x: any) =>
            this.fb.group({
              mesesDesde: [obtener(x, 'mesesDesde'), Validators.required],
              mesesHasta: [obtener(x, 'mesesHasta')],
              dias: [obtener(x, 'dias'), [Validators.required, Validators.min(0)]]
            })
          ))
        );

        this.configuracionLeyForm.setControl(
          'cesantiaPorAnio',
          this.fb.array((obtener(config, 'cesantiaPorAnio') ?? []).map((x: any) =>
            this.fb.group({
              anios: [obtener(x, 'anios'), [Validators.required, Validators.min(1)]],
              diasPorAnio: [obtener(x, 'diasPorAnio'), [Validators.required, Validators.min(0)]]
            })
          ))
        );

        this.configuracionLey = config;
        this.cargandoConfiguracionLey = false;
      },
      error: (err) => {
        console.error('Error al cargar configuración de ley:', err);
        alert('No fue posible cargar la configuración de ley laboral.');
        this.cargandoConfiguracionLey = false;
      }
    });
  }

  guardarConfiguracionLey(): void {
    if (this.configuracionLeyForm.invalid) {
      this.configuracionLeyForm.markAllAsTouched();
      alert('Revisa los campos de la configuración antes de guardar.');
      return;
    }

    const dto = this.configuracionLeyForm.getRawValue();

    this.guardandoConfiguracionLey = true;

    this.catalogoService.guardarConfiguracionLey(dto).subscribe({
      next: () => {
        alert('¡Configuración de ley laboral guardada correctamente!');
        this.guardandoConfiguracionLey = false;
        this.cargarConfiguracionLey();
      },
      error: (err) => {
        console.error('Error al guardar configuración:', err);
        alert(err.error?.mensaje || 'No fue posible guardar la configuración.');
        this.guardandoConfiguracionLey = false;
      }
    });
  }

  cambiarSeccion(seccion: 'usuarios' | 'empleados' | 'catalogos'): void {
    this.seccionActiva = seccion;

    if (seccion === 'usuarios') this.cargarUsuarios();

    if (seccion === 'empleados') this.cargarEmpleados();

    if (seccion === 'catalogos') {
      this.cargarCatalogos();
      this.cargarConfiguracionLey();
    }
  }

  abrirModal(): void {
    if (this.seccionActiva === 'usuarios') {
      
      this.editandoUsuarioId = null; // Limpiar modo edición
      this.mostrarModalUsuario = true;
      this.usuarioForm.reset({
        rol: 'Empleado',
        tipoJornada: 'Diurna',
        salarioBase: 0,
        horario: {
          horaEntrada: '08:00',
          horaSalida: '17:00',
          diasLaborales: [1, 2, 3, 4, 5]
        }
      });
    } else if (this.seccionActiva === 'empleados') {
      this.mostrarModalEmpleado = true;
      this.empleadoForm.reset({ tipoContrato: 'Indefinido' });
    } else if (this.seccionActiva === 'catalogos') {
      this.editandoCatalogoId = null;
      this.editandoTipoKey = null;
      this.mostrarModalCatalogo = true;
      this.catalogoForm.reset({
        tipoCatalogo: this.catalogoActivo,
        nombre: '',
        descripcion: '',

        // Feriados
        tipo: 'Oficial',
        reglaFecha: 'Fija',
        dia: null,
        mes: null,
        fechaEspecifica: '',
        anioVigencia: null,
        pagoObligatorio: false,
        activo: true,

        // Otros catálogos
        fecha: '',
        recargo: 1.5,
        pagaPreaviso: false,
        pagaCesantia: false,
        clave: '',
        valor: ''
      });
    }
  }

  cambiarTipoFeriado(): void {
    const tipo = this.catalogoForm.get('tipo')?.value;

    if (tipo === 'Oficial') {
      this.catalogoForm.patchValue({
        reglaFecha: 'Fija',
        fechaEspecifica: '',
        anioVigencia: null
      });
    } else if (tipo === 'Extraordinario') {
      this.catalogoForm.patchValue({
        reglaFecha: 'Especifica',
        dia: null,
        mes: null
      });
    }
  }

  editarCatalogo(cat: any): void {
    this.editandoCatalogoId = cat.id ?? null;
    this.editandoTipoKey = cat.tipoKey ?? null;
    this.catalogoActivo = cat.tipoKey;

    const raw = cat.raw || {};

    this.catalogoForm.patchValue({
      tipoCatalogo: cat.tipoKey || 'departamentos',
      nombre: raw.nombre ?? raw.Nombre ?? cat.nombre ?? '',
      descripcion:
        raw.descripcion ??
        raw.Descripcion ??
        (cat.descripcion && cat.descripcion !== '—' ? cat.descripcion : ''),

      // Feriados
      tipo: raw.tipo ?? raw.Tipo ?? 'Oficial',
      reglaFecha: raw.reglaFecha ?? raw.ReglaFecha ?? 'Fija',
      dia: raw.dia ?? raw.Dia ?? null,
      mes: raw.mes ?? raw.Mes ?? null,
      fechaEspecifica: raw.fechaEspecifica ?? raw.FechaEspecifica ?? '',
      anioVigencia: raw.anioVigencia ?? raw.AnioVigencia ?? null,
      pagoObligatorio: Boolean(raw.pagoObligatorio ?? raw.PagoObligatorio),
      activo: raw.activo ?? raw.Activo ?? true,

      // Otros catálogos
      recargo: raw.recargo ?? raw.Recargo ?? 1.5,
      pagaPreaviso: Boolean(raw.pagaPreaviso ?? raw.PagaPreaviso),
      pagaCesantia: Boolean(raw.pagaCesantia ?? raw.PagaCesantia),
      clave: raw.clave ?? raw.Clave ?? cat.id ?? '',
      valor: raw.valor ?? raw.Valor ?? ''
    });

    this.mostrarModalCatalogo = true;
  }

  cerrarModal(): void {
    this.mostrarModalUsuario = false;
    this.mostrarModalEmpleado = false;
    this.mostrarModalCatalogo = false;
    this.editandoUsuarioId = null;
    this.editandoCatalogoId = null;
    this.editandoTipoKey = null;
  }

  private extraerLista(data: any): any[] {
    let lista = data;
    if (data && Array.isArray(data.$values)) {
      lista = data.$values;
    } else if (data && Array.isArray(data.resultado)) {
      lista = data.resultado;
    }
    return Array.isArray(lista) ? lista : [];
  }

  cargarDepartamentos(): void {
    this.catalogoService.obtenerDepartamentos().subscribe({
      next: (data: any) => {
        this.departamentos = this.extraerLista(data).map((d: any) => ({
          id: d.id || d.Id,
          nombre: d.nombre || d.Nombre,
          descripcion: d.descripcion || d.Descripcion || ''
        }));
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error al cargar departamentos:', err)
    });
  }

  cargarUsuarios(): void {
    this.usuarioService.obtenerTodos().subscribe({
      next: (data: any) => {
        this.usuarios = this.extraerLista(data).map((u: any) => ({
          id: u.id || u.Id,
          identificacion: u.identificacion || u.Identificacion,
          nombre: u.nombre || u.Nombre,
          correo: u.correo || u.Correo,
          rol: u.rol || u.Rol,
          departamentoId: u.departamentoId || u.DepartamentoId,
          estado: u.estado || u.Estado
        }));

        console.log('Usuarios procesados para la tabla:', this.usuarios);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar usuarios:', err);
      }
    });

    
  }

  cargarEmpleados(): void {
    this.empleados = [];
  }

  cargarJefaturas(): void {
  this.usuarioService.obtenerJefaturasDisponibles().subscribe({
    next: (data: any) => {
      this.jefaturas = this.extraerLista(data);
      this.cdr.detectChanges();
      console.log('Jefaturas disponibles:', this.jefaturas);
    },
    error: (err) => {
      console.error('Error al cargar jefaturas:', err);
      this.jefaturas = [];
    }
  });
}
obtenerNombreDepartamento(departamentoId: string): string {
  const departamento = this.departamentos.find(
    d => d.id === departamentoId
  );

  return departamento?.nombre || 'No asignado';
}

get jefaturasFiltradas(): UsuarioRespuesta[] {
  const rol = this.usuarioForm.get('rol')?.value;
  const departamentoId = this.usuarioForm.get('departamentoId')?.value;

  if (rol === 'Empleado') {
    return this.jefaturas.filter(
      j => j.departamentoId === departamentoId
    );
  }

  return this.jefaturas;
}

get infoParametroActual(): ParametroInfo | null {
  if (this.catalogoForm.get('tipoCatalogo')?.value !== 'parametros') return null;
  const clave = String(this.catalogoForm.get('clave')?.value ?? '').trim().toLowerCase();
  return PARAMETROS_INFO[clave] ?? null;
}

  cargarCatalogos(): void {
    this.catalogoService.obtenerTodosLosCatalogos().subscribe({
      next: (res) => {
        const deptos = this.extraerLista(res.departamentos).map((d: any) => ({
          id: d.id || d.Id,
          tipoKey: 'departamentos' as TipoCatalogoApi,
          tipoCatalogo: 'Departamento',
          nombre: d.nombre || d.Nombre,
          descripcion: d.descripcion || d.Descripcion || '—',
          raw: d
        }));

        this.departamentos = deptos.map(({ id, nombre, descripcion }) => ({
          id,
          nombre,
          descripcion
        }));

        const feriados = this.extraerLista(res.feriados).map((f: any) => {
          const regla = f.reglaFecha || f.ReglaFecha;
          const dia = f.dia ?? f.Dia;
          const mes = f.mes ?? f.Mes;
          const fechaEspecifica = f.fechaEspecifica || f.FechaEspecifica;
          const anioVigencia = f.anioVigencia ?? f.AnioVigencia;
          const pagoObligatorio = f.pagoObligatorio ?? f.PagoObligatorio;
          const activo = f.activo ?? f.Activo;

          let fechaTexto = '';

          if (regla === 'Fija') {
            const meses = [
              'enero', 'febrero', 'marzo', 'abril',
              'mayo', 'junio', 'julio', 'agosto',
              'septiembre', 'octubre', 'noviembre', 'diciembre'
            ];

            fechaTexto = `${dia} de ${meses[mes - 1]}`;
          } else if (regla === 'JuevesSanto') {
            fechaTexto = 'Jueves Santo (fecha móvil)';
          } else if (regla === 'ViernesSanto') {
            fechaTexto = 'Viernes Santo (fecha móvil)';
          } else if (regla === 'Especifica') {
            fechaTexto = `${fechaEspecifica} (${anioVigencia})`;
          }

          return {
            id: f.id || f.Id,
            tipoKey: 'feriados' as TipoCatalogoApi,
            tipoCatalogo: 'Feriado',
            nombre: f.nombre || f.Nombre,
            fecha: fechaTexto,
            pagoObligatorio: pagoObligatorio,
            raw: f
          };
        });

        const motivos = this.extraerLista(res.motivosLiquidacion).map((m: any) => ({
          id: m.id || m.Id,
          tipoKey: 'motivos-liquidacion' as TipoCatalogoApi,
          tipoCatalogo: 'Motivo de liquidación',
          nombre: m.nombre || m.Nombre,
          pagaPreaviso: Boolean(m.pagaPreaviso ?? m.PagaPreaviso),
          pagaCesantia: Boolean(m.pagaCesantia ?? m.PagaCesantia),
          raw: m
        }));

        const horasExtra = this.extraerLista(res.tiposHoraExtra).map((h: any) => ({
          id: h.id || h.Id,
          tipoKey: 'tipos-hora-extra' as TipoCatalogoApi,
          tipoCatalogo: 'Tipo de hora extra',
          nombre: h.nombre || h.Nombre,
          descripcion: `${h.descripcion || h.Descripcion || 'Sin descripción'} | Recargo: ${h.recargo ?? h.Recargo}`,
          raw: h
        }));

        const permisos = this.extraerLista(res.tiposPermiso).map((p: any) => ({
          id: p.id || p.Id,
          tipoKey: 'tipos-permiso' as TipoCatalogoApi,
          tipoCatalogo: 'Tipo de permiso',
          nombre: p.nombre || p.Nombre,
          descripcion: p.descripcion || p.Descripcion || '—',
          raw: p
        }));

        const parametros = this.extraerLista(res.parametros).map((pa: any) => {
          const clave = pa.clave || pa.Clave;
          const valor = pa.valor ?? pa.Valor;
          const info = infoParametro(clave);

          return {
            id: clave,
            tipoKey: 'parametros' as TipoCatalogoApi,
            tipoCatalogo: 'Parámetro',
            nombre: `${info.grupo} · ${info.etiqueta}: ${this.formatearValorParametro(valor, info)}`,
            descripcion: info.ayuda || pa.descripcion || pa.Descripcion || '—',
            raw: pa
          };
        });

        this.catalogos = [
          ...deptos,
          ...feriados,
          ...motivos,
          ...horasExtra,
          ...permisos,
          ...parametros
        ];

        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error al cargar catálogos:', err)
    });
  }

  private formatearValorParametro(valor: any, info: ParametroInfo): string {
  const opcion = info.opciones?.find(o => o.valor === Number(valor));
  if (opcion) return opcion.texto;
  return info.unidad ? `${valor} ${info.unidad}` : String(valor);
}

  guardarUsuario(): void {
    const passwordControl = this.usuarioForm.get('password');

    // La contraseña es obligatoria únicamente al crear un usuario
    if (this.editandoUsuarioId) {
      passwordControl?.clearValidators();
    } else {
      passwordControl?.setValidators([
        Validators.required,
        Validators.minLength(8)
      ]);
    }

    passwordControl?.updateValueAndValidity();

    if (this.usuarioForm.invalid) {
      this.usuarioForm.markAllAsTouched();

      const nombresCampos: { [key: string]: string } = {
        identificacion: 'Identificación',
        nombre: 'Nombre',
        correo: 'Correo electrónico',
        rol: 'Rol',
        departamentoId: 'Departamento',
        puesto: 'Puesto',
        jefaturaDirectaId: 'Jefatura directa',
        fechaIngreso: 'Fecha de ingreso',
        salarioBase: 'Salario base',
        password: 'Contraseña',
        tipoJornada: 'Tipo de jornada'
      };

      const camposInvalidos = Object.keys(this.usuarioForm.controls)
        .filter(campo => this.usuarioForm.get(campo)?.invalid)
        .map(campo => nombresCampos[campo] || campo);

      alert('Revisa los siguientes campos: ' + camposInvalidos.join(', '));
      return;
    }

    const raw = this.usuarioForm.value;

    const payload = {
      ...raw,
      jefaturaDirectaId: raw.jefaturaDirectaId?.toString().trim()
        ? raw.jefaturaDirectaId.toString().trim()
        : null,
      fotoUrl: raw.fotoUrl?.toString().trim()
        ? raw.fotoUrl.toString().trim()
        : null,
      salarioBase: Number(raw.salarioBase)
    };

    if (this.editandoUsuarioId) {
      const { password, ...datosActualizar } = payload;

      this.usuarioService.actualizar(
        this.editandoUsuarioId,
        datosActualizar
      ).subscribe({
        next: () => {
          alert('¡Usuario actualizado con éxito!');
          this.cerrarModal();
          this.cargarUsuarios();
          this.cargarJefaturas();
        },
        error: (err) => {
          console.error('Error al actualizar usuario:', err);
          alert(err.error?.mensaje || 'Error al actualizar el usuario');
        }
      });

    } else {
      this.usuarioService.crear(payload).subscribe({
        next: () => {
          alert('¡Usuario creado con éxito!');
          this.cerrarModal();
          this.cargarUsuarios();
          this.cargarJefaturas();
        },
        error: (err) => {
          console.error('Error al crear usuario:', err);
          alert(err.error?.mensaje || 'Error al guardar el usuario');
        }
      });
    }
  }

  editarUsuario(usuario: any): void {
    const id = usuario.id || usuario.Id;

    this.usuarioService.obtenerPorId(id).subscribe({
      next: (u: any) => {
        this.editandoUsuarioId = id;

        this.usuarioForm.patchValue({
          identificacion: u.identificacion ?? u.Identificacion,
          nombre: u.nombre ?? u.Nombre,
          correo: u.correo ?? u.Correo,
          rol: u.rol ?? u.Rol,
          departamentoId: u.departamentoId ?? u.DepartamentoId,
          puesto: u.puesto ?? u.Puesto,
          jefaturaDirectaId: u.jefaturaDirectaId ?? u.JefaturaDirectaId,
          fechaIngreso: (u.fechaIngreso ?? u.FechaIngreso)?.substring(0, 10),
          salarioBase: u.salarioBase ?? u.SalarioBase,
          tipoJornada: u.tipoJornada ?? u.TipoJornada,
          fotoUrl: u.fotoUrl ?? u.FotoUrl,
          password: '',
          horario: {
            horaEntrada: u.horario?.horaEntrada ?? u.Horario?.HoraEntrada,
            horaSalida: u.horario?.horaSalida ?? u.Horario?.HoraSalida,
            diasLaborales: u.horario?.diasLaborales ?? u.Horario?.DiasLaborales
          }
        });

        this.usuarioForm.get('password')?.clearValidators();
        this.usuarioForm.get('password')?.updateValueAndValidity();

        this.mostrarModalUsuario = true;
      },
      error: (err) => {
        console.error('Error al obtener usuario:', err);
        alert(err.error?.mensaje || 'No fue posible cargar el usuario.');
      }
    });
  }

  guardarEmpleado(): void {
    if (this.empleadoForm.invalid) {
      this.empleadoForm.markAllAsTouched();
      return;
    }
    alert('¡Empleado guardado con éxito!');
    this.cerrarModal();
  }

  guardarCatalogo(): void {
    const formVal = this.catalogoForm.value;
    const tipo: TipoCatalogoApi = this.editandoTipoKey || formVal.tipoCatalogo;

    if (tipo === 'parametros') {
      const clave = (this.editandoCatalogoId || formVal.clave || '').trim().toLowerCase();
      if (!clave || !formVal.valor?.toString().trim()) {
        alert('La clave y el valor son obligatorios para parámetros.');
        return;
      }

      this.catalogoService
        .guardarParametro(clave, {
          valor: String(formVal.valor).trim(),
          descripcion: formVal.descripcion?.trim() || null
        })
        .subscribe({
          next: () => {
            alert('¡Parámetro guardado con éxito!');
            this.cerrarModal();
            this.cargarCatalogos();
          },
          error: (err) => alert(err.error?.mensaje || 'Error al guardar parámetro')
        });
      return;
    }

    let payload: any;
    switch (tipo) {
      case 'feriados': {
        if (!formVal.nombre?.trim()) {
          alert('El nombre del feriado es obligatorio.');
          return;
        }

        const esEspecifica = formVal.reglaFecha === 'Especifica';
        const esFija = formVal.reglaFecha === 'Fija';

        if (esFija && (!formVal.dia || !formVal.mes)) {
          alert('Debes indicar el día y el mes del feriado.');
          return;
        }

        if (esEspecifica && (!formVal.fechaEspecifica || !formVal.anioVigencia)) {
          alert('Los feriados extraordinarios requieren fecha y año.');
          return;
        }

        if (
          formVal.tipo === 'Extraordinario' &&
          !esEspecifica
        ) {
          alert('Los feriados extraordinarios deben tener una fecha específica.');
          return;
        }

        if (
          formVal.tipo === 'Oficial' &&
          esEspecifica
        ) {
          alert('Los feriados oficiales deben utilizar una regla recurrente.');
          return;
        }

        payload = {
          nombre: formVal.nombre.trim(),
          tipo: formVal.tipo,
          reglaFecha: formVal.reglaFecha,
          dia: esFija ? Number(formVal.dia) : null,
          mes: esFija ? Number(formVal.mes) : null,
          fechaEspecifica: esEspecifica ? formVal.fechaEspecifica : null,
          anioVigencia: esEspecifica ? Number(formVal.anioVigencia) : null,
          pagoObligatorio: Boolean(formVal.pagoObligatorio),
          activo: Boolean(formVal.activo)
        };
        break;
      }

      case 'motivos-liquidacion':
        if (!formVal.nombre?.trim()) {
          alert('El nombre es obligatorio.');
          return;
        }
        payload = {
          nombre: formVal.nombre.trim(),
          descripcion: formVal.descripcion?.trim() || null,
          pagaPreaviso: Boolean(formVal.pagaPreaviso),
          pagaCesantia: Boolean(formVal.pagaCesantia)
        };
        break;

      case 'tipos-hora-extra':
        if (!formVal.nombre?.trim()) {
          alert('El nombre es obligatorio.');
          return;
        }
        payload = {
          nombre: formVal.nombre.trim(),
          descripcion: formVal.descripcion?.trim() || null,
          recargo: Number(formVal.recargo)
        };
        break;

      case 'departamentos':
      case 'tipos-permiso':
      default:
        if (!formVal.nombre?.trim()) {
          alert('El nombre es obligatorio.');
          return;
        }
        payload = {
          nombre: formVal.nombre.trim(),
          descripcion: formVal.descripcion?.trim() || null
        };
        break;
    }

    const peticion = this.editandoCatalogoId
      ? this.catalogoService.actualizar(
        tipo as
        | 'departamentos'
        | 'feriados'
        | 'motivos-liquidacion'
        | 'tipos-hora-extra'
        | 'tipos-permiso',
        this.editandoCatalogoId,
        payload
      )
      : this.catalogoService.crear(tipo, payload);

    peticion.subscribe({
      next: () => {
        alert(
          this.editandoCatalogoId
            ? '¡Registro actualizado con éxito!'
            : '¡Registro creado con éxito!'
        );
        this.cerrarModal();
        this.cargarCatalogos();
        if (tipo === 'departamentos') {
          this.cargarDepartamentos();
        }
      },
      error: (err) => alert(err.error?.mensaje || 'Error al guardar el registro')
    });
  }

  inactivarUsuario(id: string): void {
    if (confirm('¿Desea inactivar este registro?')) {
      this.usuarioService.inactivar(id).subscribe({
        next: () => this.cargarUsuarios(),
        error: (err) => alert(err.error?.mensaje || 'Error al inactivar')
      });
    }
  }
}