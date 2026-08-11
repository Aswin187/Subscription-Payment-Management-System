'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter, useParams } from 'next/navigation';
import SidebarLayout from '../../../../components/SidebarLayout';
import Card from '../../../../components/ui/Card';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import Button from '../../../../components/ui/Button';
import LoadingState from '../../../../components/ui/LoadingState';
import ErrorState from '../../../../components/ui/ErrorState';
import api from '../../../../services/api';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

const customerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().optional().nullable(),
  status: z.enum(['ACTIVE', 'INACTIVE']),
});

type CustomerForm = z.infer<typeof customerSchema>;

export default function EditCustomerPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [loadingDetails, setLoadingDetails] = useState(true);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CustomerForm>({
    resolver: zodResolver(customerSchema),
  });

  const fetchCustomerDetails = async () => {
    setLoadingDetails(true);
    setErrorDetails(null);
    try {
      const response = await api.get(`/customers/${id}`);
      const customer = response.data.data;
      setValue('name', customer.name);
      setValue('email', customer.email);
      setValue('phone', customer.phone || '');
      setValue('status', customer.status);
    } catch (err: any) {
      setErrorDetails('Failed to load customer profile details.');
    } finally {
      setLoadingDetails(false);
    }
  };

  useEffect(() => {
    fetchCustomerDetails();
  }, [id]);

  const onSubmit = async (data: CustomerForm) => {
    setLoading(true);
    setSubmitError(null);
    try {
      await api.put(`/customers/${id}`, data);
      router.push('/customers');
    } catch (err: any) {
      setSubmitError(err.response?.data?.message || 'Failed to update customer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SidebarLayout>
      <div className="flex flex-col gap-6 max-w-2xl">
        <Link href="/customers" className="flex items-center gap-2 text-xs font-semibold text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white uppercase tracking-wider transition-colors w-fit">
          <ArrowLeft size={14} />
          Back to directory
        </Link>
        <div>
          <h1 className="text-3xl font-extrabold text-neutral-900 dark:text-white tracking-tight transition-colors">Edit Customer</h1>
          <p className="text-sm text-neutral-550 dark:text-neutral-400 mt-1 transition-colors">Modify existing customer details.</p>
        </div>

        {submitError && (
          <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-3 text-xs font-medium text-rose-605 dark:text-rose-450 transition-colors">
            {submitError}
          </div>
        )}

        {loadingDetails ? (
          <LoadingState message="Fetching customer profile..." />
        ) : errorDetails ? (
          <ErrorState onRetry={fetchCustomerDetails} message={errorDetails} />
        ) : (
          <Card>
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
              <Input
                label="Full Name"
                placeholder="e.g. John Doe"
                error={errors.name?.message}
                {...register('name')}
              />

              <Input
                label="Email Address"
                type="email"
                placeholder="e.g. john@example.com"
                error={errors.email?.message}
                {...register('email')}
              />

              <Input
                label="Phone Number"
                placeholder="e.g. 9876543210"
                error={errors.phone?.message}
                {...register('phone')}
              />

              <Select
                label="Status"
                options={[
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'INACTIVE', label: 'Inactive' },
                ]}
                error={errors.status?.message}
                {...register('status')}
              />

              <div className="flex justify-end gap-3 mt-4 border-t border-neutral-200 dark:border-neutral-800/60 pt-5 transition-colors">
                <Link href="/customers">
                  <Button type="button" variant="ghost">Cancel</Button>
                </Link>
                <Button type="submit" isLoading={loading}>
                  Save Changes
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>
    </SidebarLayout>
  );
}
