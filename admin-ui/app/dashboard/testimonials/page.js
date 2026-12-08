'use client';

import { useState, useEffect } from 'react';
import Toast from '../../../components/Toast';
import Modal from '../../../components/Modal';
import { apiRequest, PUBLIC_SITE_URL } from '../../../lib/api';

export default function TestimonialsAdminPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    role: '',
    location: 'Kerala',
    rating: 5,
    text: '',
    order: 1,
    isActive: true,
  });

  const fetchTestimonials = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/admin/testimonials');
      if (res && res.success) {
        setItems(res.data || []);
      }
    } catch (err) {
      setToastMsg('Failed to load testimonials.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestimonials();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setFormData({
      name: '',
      role: '',
      location: 'Kerala',
      rating: 5,
      text: '',
      order: items.length + 1,
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item._id || item.id);
    setFormData({
      name: item.name || '',
      role: item.role || '',
      location: item.location || 'Kerala',
      rating: item.rating || 5,
      text: item.text || '',
      order: item.order || 1,
      isActive: item.isActive !== false,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.text.trim()) {
      setToastMsg('Client name and review text are required.');
      return;
    }

    setSaving(true);
    try {
      const url = editingId ? `/admin/testimonials/${editingId}` : '/admin/testimonials';
      const method = editingId ? 'PUT' : 'POST';
      const res = await apiRequest(url, {
        method,
        body: JSON.stringify(formData),
      });

      if (res && res.success) {
        setToastMsg(editingId ? 'Testimonial updated!' : 'Testimonial added!');
        setIsModalOpen(false);
        fetchTestimonials();
      } else {
        setToastMsg(res?.message || 'Failed to save testimonial.');
      }
    } catch (err) {
      setToastMsg('Error saving testimonial.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item) => {
    const id = item._id || item.id;
    try {
      const res = await apiRequest(`/admin/testimonials/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      if (res && res.success) {
        setToastMsg(`Testimonial ${!item.isActive ? 'activated' : 'hidden'}.`);
        fetchTestimonials();
      }
    } catch (err) {
      setToastMsg('Failed to update status.');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this testimonial?')) return;
    try {
      const res = await apiRequest(`/admin/testimonials/${id}`, { method: 'DELETE' });
      if (res && res.success) {
        setToastMsg('Testimonial deleted.');
        fetchTestimonials();
      }
    } catch (err) {
      setToastMsg('Failed to delete testimonial.');
    }
  };

  return (
    <div style={{ padding: '8px 0' }}>
      <Toast message={toastMsg} onClose={() => setToastMsg('')} />

      {/* Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          marginBottom: '28px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>
            Client Testimonials
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>
            Upload and manage client reviews displayed on the live website ({items.length} total).
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <a
            href={`${PUBLIC_SITE_URL}/#reviews`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            View Live Section
          </a>
          <button type="button" className="btn-primary" onClick={openCreateModal}>
            + Add Testimonial
          </button>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
          Loading testimonials...
        </div>
      ) : items.length === 0 ? (
        <div
          style={{
            background: '#ffffff',
            borderRadius: '12px',
            padding: '48px 24px',
            textAlign: 'center',
            border: '1px solid #e5e7eb',
          }}
        >
          <p style={{ color: '#6b7280', marginBottom: '16px' }}>No testimonials added yet.</p>
          <button type="button" className="btn-primary" onClick={openCreateModal}>
            + Add First Testimonial
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '20px',
          }}
        >
          {items.map((item) => {
            const id = item._id || item.id;
            return (
              <div
                key={id}
                style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  padding: '22px',
                  border: '1px solid #e5e7eb',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '16px',
                  opacity: item.isActive === false ? 0.65 : 1,
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ color: '#f59e0b', fontWeight: 700, fontSize: '0.9rem' }}>
                      {'★'.repeat(item.rating || 5)}{'☆'.repeat(5 - (item.rating || 5))}
                    </span>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: '9999px',
                        background: item.isActive !== false ? '#dcfce7' : '#f1f5f9',
                        color: item.isActive !== false ? '#15803d' : '#64748b',
                      }}
                    >
                      {item.isActive !== false ? 'Active' : 'Hidden'}
                    </span>
                  </div>

                  <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.6, margin: '0 0 14px' }}>
                    &ldquo;{item.text}&rdquo;
                  </p>
                </div>

                <div>
                  <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '12px', marginBottom: '14px' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>{item.name}</div>
                    <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                      {item.role} • {item.location}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                      onClick={() => openEditModal(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                      onClick={() => handleToggleActive(item)}
                    >
                      {item.isActive !== false ? 'Hide' : 'Show'}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '0.82rem', color: '#dc2626', borderColor: '#fecaca' }}
                      onClick={() => handleDelete(id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'Edit Testimonial' : 'Add New Testimonial'}
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>
              Client Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Arjun Menon"
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>
                Role / Company
              </label>
              <input
                type="text"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                placeholder="e.g. Marketing Head"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>
                Location
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g. Kochi, Kerala"
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>
                Rating (1-5)
              </label>
              <select
                value={formData.rating}
                onChange={(e) => setFormData({ ...formData, rating: Number(e.target.value) })}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db' }}
              >
                <option value={5}>5 Stars</option>
                <option value={4}>4 Stars</option>
                <option value={3}>3 Stars</option>
                <option value={2}>2 Stars</option>
                <option value={1}>1 Star</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>
                Display Order
              </label>
              <input
                type="number"
                min={1}
                value={formData.order}
                onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>
              Review Text *
            </label>
            <textarea
              required
              rows={4}
              value={formData.text}
              onChange={(e) => setFormData({ ...formData, text: e.target.value })}
              placeholder="Write the client's testimonial..."
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db' }}
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
            />
            Visible on live website
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Testimonial' : 'Add Testimonial'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
