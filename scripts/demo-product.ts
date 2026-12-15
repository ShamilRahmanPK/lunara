// Dev helper: adds one demo product so the storefront has something to show. Safe to re-run.
import { config } from 'dotenv';
config({ path: '.env.local', quiet: true });
import { connectDb } from '../src/lib/db';
import { Admin } from '../src/modules/admin/model';
import { Category, Product } from '../src/modules/catalog/model';
import { createProduct } from '../src/modules/catalog/service';

(async () => {
  await connectDb();
  if (await Product.exists({ title: 'DEMO Gold Hoops' })) return process.exit(0);
  const owner = (await Admin.findOne({ role: 'owner' }))!;
  const cat = (await Category.findOne({ slug: 'earrings' }))!;
  const p = await createProduct(
    {
      title: 'DEMO Gold Hoops',
      description: 'Demo product for development. Delete me.',
      categoryId: String(cat._id),
      price: 49900,
      compareAtPrice: 69900,
      weightGrams: 12,
      isAntiTarnish: true,
      variants: [{ size: 'Small', stock: 5 }, { size: 'Large', stock: 2 }],
    },
    { adminId: owner._id, role: 'owner' },
  );
  console.log('Created', p.code);
  process.exit(0);
})();
