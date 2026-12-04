import { products, cupDeposit } from '../../constants/products';
import { FREE_TYPES, freeTypeOf } from '../../utils/freeType';

// "1 objednávka", "2 objednávky", "5 objednávek"
const ordersLabel = (count) => {
  if (count === 1) return '1 objednávka';
  if (count >= 2 && count <= 4) return `${count} objednávky`;
  return `${count} objednávek`;
};

const StatisticsView = ({ orders }) => {
  const calculateStats = () => {
    // Separate staff orders from regular orders
    const regularOrders = orders.filter(order => !order.is_staff_order);
    const staffOrders = orders.filter(order => order.is_staff_order);

    // Revenue = drinks sold in regular orders. Cup deposits (auto cups,
    // extra cups) and cup returns are money held for customers, not revenue.
    const productIds = new Set(products.map(product => product.id));
    const totalRevenue = regularOrders.reduce((sum, order) => {
      const orderRevenue = order.items
        .filter(item => productIds.has(item.id))
        .reduce((itemSum, item) => itemSum + item.price, 0);
      return sum + orderRevenue;
    }, 0);

    // Free orders by kind (internal / PASTELKA): orders, drinks given out,
    // and what those drinks would have cost (cup deposits not counted)
    const free = {};
    Object.keys(FREE_TYPES).forEach(type => {
      const byProduct = {};
      products.forEach(product => {
        byProduct[product.id] = { count: 0, value: 0 };
      });
      free[type] = { orders: 0, drinks: 0, value: 0, byProduct };
    });
    staffOrders.forEach(order => {
      const kind = free[freeTypeOf(order)];
      kind.orders += 1;
      order.items
        .filter(item => productIds.has(item.id))
        .forEach(item => {
          kind.drinks += 1;
          kind.value += item.price;
          kind.byProduct[item.id].count += 1;
          kind.byProduct[item.id].value += item.price;
        });
    });
    const freeDrinksCount = Object.values(free).reduce((sum, kind) => sum + kind.drinks, 0);

    const itemsSold = {};
    const freeItemsSold = {};
    products.forEach(product => {
      itemsSold[product.name] = 0;
      freeItemsSold[product.name] = 0;
    });

    // Track extra cups separately
    let extraCupsCount = 0;

    orders.forEach(order => {
      order.items.forEach(item => {
        if (Object.prototype.hasOwnProperty.call(itemsSold, item.name)) {
          if (order.is_staff_order) {
            freeItemsSold[item.name] += 1;
          } else {
            itemsSold[item.name] += 1;
          }
        }
        // Track extra cups (sold separately, not auto-added with beverages)
        if (item.id === 'cup-extra' && !order.is_staff_order) {
          extraCupsCount += 1;
        }
      });
    });

    const revenuePerItem = {};
    products.forEach(product => {
      revenuePerItem[product.name] = 0;
    });

    // Only count revenue from regular orders (exclude staff orders)
    regularOrders.forEach(order => {
      order.items.forEach(item => {
        if (Object.prototype.hasOwnProperty.call(revenuePerItem, item.name)) {
          revenuePerItem[item.name] += item.price;
        }
      });
    });

    // Money taken in (paid orders only): drinks + cup deposits − returned deposits.
    // This is what the cash box and the QR payments together should add up to.
    const till = { depositsTaken: 0, cupsOut: 0, depositsReturned: 0, cupsReturned: 0 };
    regularOrders.forEach(order => {
      order.items.forEach(item => {
        if (item.id === 'cup' || item.id === 'cup-extra') {
          till.depositsTaken += item.price;
          till.cupsOut += 1;
        } else if (item.id === 'return') {
          till.depositsReturned += item.price; // negative
          till.cupsReturned += 1;
        }
      });
    });
    till.total = totalRevenue + till.depositsTaken + till.depositsReturned;

    // Split of the money taken in by how it was paid (adds up to till.total).
    // unknown: orders from before payment methods were recorded.
    till.byMethod = { cash: 0, qr: 0, unknown: 0 };
    till.countByMethod = { cash: 0, qr: 0, unknown: 0 };
    regularOrders.forEach(order => {
      const amount = order.items.reduce((sum, item) => sum + item.price, 0);
      const method = order.payment_method === 'cash' || order.payment_method === 'qr'
        ? order.payment_method
        : 'unknown';
      till.byMethod[method] += amount;
      till.countByMethod[method] += 1;
    });
    till.cupsNotReturned = Math.max(0, till.cupsOut - till.cupsReturned);

    return {
      till,
      totalRevenue,
      totalOrders: regularOrders.length,
      itemsSold,
      freeItemsSold,
      revenuePerItem,
      totalItemsSold: Object.values(itemsSold).reduce((sum, count) => sum + count, 0),
      extraCupsCount,
      free,
      freeDrinksCount,
    };
  };

  const stats = calculateStats();

  return (
    <section className="section statistics-view">
      <div className="container">
        <div className="columns mb-5">
          <div className="column">
            <div className="box has-text-centered">
              <p className="heading">Placené objednávky</p>
              <p className="title is-1 has-text-danger">{stats.totalOrders}</p>
            </div>
          </div>

          <div className="column">
            <div className="box has-text-centered">
              <p className="heading">Prodané položky</p>
              <p className="title is-1 has-text-info">{stats.totalItemsSold}</p>
            </div>
          </div>

          <div className="column">
            <div className="box has-text-centered">
              <p className="heading">Celkový obrat</p>
              <p className="title is-1 has-text-success">{stats.totalRevenue.toFixed(0)},-</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="columns mb-5">
          {Object.entries(FREE_TYPES).map(([type, { label, textClass }]) => {
            const kind = stats.free[type];
            return (
              <div className="column" key={type}>
                <div className="box has-text-centered">
                  <p className="heading">{label}</p>
                  <p className={`title is-1 ${textClass}`}>{kind.drinks}</p>
                  <p className="subtitle is-6 has-text-grey mb-3">
                    {kind.drinks === 1 ? 'nápoj' : kind.drinks >= 2 && kind.drinks <= 4 ? 'nápoje' : 'nápojů'}
                    {' '}· {ordersLabel(kind.orders)}
                  </p>
                  <table className="table is-fullwidth is-narrow free-table">
                    <tbody>
                      {products.map(product => {
                        const line = kind.byProduct[product.id];
                        return (
                          <tr key={product.id} className={line.count === 0 ? 'free-table__empty' : ''}>
                            <td className="has-text-left">{product.name}</td>
                            <td className="has-text-right">{line.count} ×</td>
                            <td className="has-text-right">{line.count > 0 ? `${line.value.toFixed(0)},-` : ''}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr>
                        <th className="has-text-left" colSpan="2">v hodnotě</th>
                        <th className="has-text-right">{kind.value.toFixed(0)},-</th>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            );
          })}
        </div>

        <div className="box mb-5">
          <h2 className="title is-3 mb-4">V pokladně</h2>
          <table className="table is-fullwidth till-table">
            <tbody>
              <tr>
                <td>Nápoje (obrat)</td>
                <td className="has-text-right">{stats.totalRevenue.toFixed(0)},-</td>
              </tr>
              <tr>
                <td>Přijaté zálohy ({stats.till.cupsOut} kelímků)</td>
                <td className="has-text-right">+{stats.till.depositsTaken.toFixed(0)},-</td>
              </tr>
              <tr>
                <td>Vrácené zálohy ({stats.till.cupsReturned} kelímků)</td>
                <td className="has-text-right">{stats.till.depositsReturned.toFixed(0)},-</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th>Celkem přijato</th>
                <th className="has-text-right">{stats.till.total.toFixed(0)},-</th>
              </tr>
            </tfoot>
          </table>

          <table className="table is-fullwidth till-table till-table--split">
            <tbody>
              <tr>
                <td>z toho hotově (do pokladny) <span className="has-text-grey">· {ordersLabel(stats.till.countByMethod.cash)}</span></td>
                <td className="has-text-right has-text-weight-bold">{stats.till.byMethod.cash.toFixed(0)},-</td>
              </tr>
              <tr>
                <td>z toho QR (na účet) <span className="has-text-grey">· {ordersLabel(stats.till.countByMethod.qr)}</span></td>
                <td className="has-text-right has-text-weight-bold">{stats.till.byMethod.qr.toFixed(0)},-</td>
              </tr>
              {stats.till.byMethod.unknown !== 0 && (
                <tr>
                  <td>nezjištěno (starší objednávky) <span className="has-text-grey">· {ordersLabel(stats.till.countByMethod.unknown)}</span></td>
                  <td className="has-text-right">{stats.till.byMethod.unknown.toFixed(0)},-</td>
                </tr>
              )}
            </tbody>
          </table>
          <p className="has-text-grey">
            Kelímky nevrácené: <strong>{stats.till.cupsNotReturned}</strong>
            {' '}({(stats.till.cupsNotReturned * cupDeposit).toFixed(0)},- na zálohách)
          </p>
          <p className="notification has-text-grey has-text-centered mt-4">
            Objednávky zdarma (interní a&nbsp;PASTELKA) nejsou započítány.
          </p>
        </div>

        <div className="box mb-5">
          <h2 className="title is-3 mb-4">Prodeje podle položek</h2>
          <div className="product-stats">
            {products.map(product => {
              const count = stats.itemsSold[product.name];
              const revenue = stats.revenuePerItem[product.name];
              const freeCount = stats.freeItemsSold[product.name];
              const totalCount = count + freeCount;
              const allItemsTotal = stats.totalItemsSold + stats.freeDrinksCount;
              const percentage = allItemsTotal > 0
                ? (totalCount / allItemsTotal * 100).toFixed(1)
                : 0;

              return (
                <article key={product.id} className="product-stat-item mb-5 pb-4">
                  <div className="level is-mobile mb-2">
                    <div className="level-left">
                      <div className="level-item">
                        <h3 className="title is-5">{product.name}</h3>
                      </div>
                    </div>
                    <div className="level-right">
                      <div className="level-item">
                        <span className="tag is-light">{percentage}%</span>
                      </div>
                    </div>
                  </div>

                  <div className="columns">
                    <div className="column">
                      <p className="has-text-grey">Celkem:</p>
                      <p className="title is-4 has-text-danger">{totalCount}</p>
                    </div>

                    <div className="column">
                      <p className="has-text-grey">Prodané kusy:</p>
                      <p className="title is-4 has-text-info">{count}</p>
                    </div>

                    <div className="column">
                      <p className="has-text-grey">Bezplatně:</p>
                      <p className="title is-4 has-text-warning">{freeCount}</p>
                    </div>

                    <div className="column">
                      <p className="has-text-grey">Obrat:</p>
                      <p className="title is-4 has-text-success">{revenue.toFixed(0)},-</p>
                    </div>
                  </div>

                  <progress
                    className="progress is-primary"
                    value={percentage}
                    max="100"
                  >
                    {percentage}%
                  </progress>
                </article>
              );
            })}
          </div>
          <p className="notification has-text-grey has-text-centered">
            Zálohy za kelímky nejsou započítávány do&nbsp;obratu.
          </p>
        </div>

        <div className="box">
          <h2 className="title is-3 mb-4">Další statistiky</h2>
          <div className="columns">
            <div className="column is-4">
              <p className="has-text-grey mb-2">Průměrná hodnota objednávky</p>
              <p className="title is-2">
                {stats.totalOrders > 0 ? (stats.totalRevenue / stats.totalOrders).toFixed(0) : '0'},-
              </p>
            </div>
            <div className="column is-4">
              <p className="has-text-grey mb-2">Průměr položek na objednávku</p>
              <p className="title is-2">
                {stats.totalOrders > 0 ? (stats.totalItemsSold / stats.totalOrders).toFixed(1) : '0'}
              </p>
            </div>
            {stats.extraCupsCount > 0 && (
              <div className="column is-3">
                <p className="has-text-grey mb-2">Vydáno prázdných kelímků</p>
                <p className="title is-2">
                  {stats.extraCupsCount}
                </p>
              </div>
            )}
          </div>
          <p className="notification has-text-grey has-text-centered">
            Průměry zohledňují pouze placené objednávky.
          </p>
        </div>

        {stats.totalOrders === 0 && (
          <div className="notification is-warning mt-5">
            <p className="has-text-weight-semibold">Zatím žádné objednávky</p>
            <p>Statistiky se zobrazí po vytvoření objednávek.</p>
          </div>
        )}

      </div>
    </section>
  );
};

export default StatisticsView;
